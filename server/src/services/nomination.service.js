import { Nomination } from '../models/Nomination.js';
import { Award } from '../models/Award.js';
import { ApiError, conflict, notFound, badRequest, validation } from '../utils/ApiError.js';
import { generateNominationId } from '../utils/generateNominationId.js';

export const MAX_CATEGORIES_PER_USER = 2;

/** Distinct award categories this user has already nominated in. */
const distinctCategories = (userId) =>
  Nomination.find({ user: userId }).distinct('award').exec();

/**
 * Creates a nomination after enforcing every business rule.
 * Order matters — cheapest, most user-fixable failures first:
 *
 *   1. award exists and is active
 *   2. award accepts the chosen age group
 *   3. guardian present for minors / rejected for adults (Zod ran first,
 *      this re-checks after the award context is known)
 *   4. no duplicate nomination (user + award)
 *   5. two-category limit
 *   6. unique human-facing nominationId (unique index as backstop)
 */
export async function createSubmission(user, payload) {
  const award = await Award.findById(payload.awardId);
  if (!award) {
    throw notFound('AWARD_NOT_FOUND', 'That award category no longer exists.');
  }
  if (!award.isActive) {
    throw badRequest('AWARD_INACTIVE', 'Nominations are closed for that category.');
  }
  if (!award.ageGroups.includes(payload.ageGroup)) {
    throw validation({
      ageGroup: `“${award.title}” accepts age groups ${award.ageGroups.join(', ')} only.`,
    });
  }

  if (payload.ageGroup === '8-17' && !payload.guardian) {
    throw validation({ guardian: 'Parent or legal guardian information is required for ages 8–17.' });
  }

  const nominatedCategories = await distinctCategories(user.id);

  const alreadyInThisCategory = nominatedCategories.some((id) => id.equals(award._id));
  if (alreadyInThisCategory) {
    throw conflict(
      'DUPLICATE_NOMINATION',
      `You have already nominated in “${award.title}”. Each category allows one nomination.`,
    );
  }

  if (nominatedCategories.length >= MAX_CATEGORIES_PER_USER) {
    throw conflict(
      'NOMINATION_LIMIT_REACHED',
      `Nominations are limited to ${MAX_CATEGORIES_PER_USER} award categories per account. You have already used both.`,
    );
  }

  // Generate the human-facing ID with a bounded retry on collision.
  let nominationId = generateNominationId();
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const clash = await Nomination.exists({ nominationId });
    if (!clash) break;
    nominationId = generateNominationId();
  }

  try {
    return await Nomination.create({
      nominationId,
      user: user.id,
      award: award._id,
      nominationType: payload.nominationType,
      nomineeName: payload.nomineeName,
      ageGroup: payload.ageGroup,
      mobile: payload.mobile,
      email: payload.email,
      socialUrl: payload.socialUrl ?? '',
      bio: payload.bio,
      guardian: payload.ageGroup === '8-17' ? payload.guardian : null,
      status: 'pending',
    });
  } catch (err) {
    // The unique (user, award) index is the atomic backstop for concurrent writes.
    if (err?.code === 11000 && err?.keyPattern?.user) {
      throw conflict(
        'DUPLICATE_NOMINATION',
        `You have already nominated in “${award.title}”. Each category allows one nomination.`,
      );
    }
    if (err?.code === 11000 && err?.keyPattern?.nominationId) {
      throw new ApiError(500, 'INTERNAL_ERROR', 'Could not assign a nomination ID. Please retry.');
    }
    throw err;
  }
}

/** The user's own submissions, newest first, with award titles and remarks. */
export function listOwn(user) {
  return Nomination.find({ user: user.id })
    .sort({ createdAt: -1 })
    .populate('award', 'title slug')
    .lean({ getters: true });
}

/** Categories this user has already nominated in — powers the form's guidance. */
export async function categoryUsage(user) {
  const nominations = await Nomination.find({ user: user.id })
    .select('award')
    .populate('award', 'title')
    .lean();
  return {
    remaining: MAX_CATEGORIES_PER_USER - nominations.length,
    categories: nominations.map((n) => ({
      id: n.award?._id ?? null,
      title: n.award?.title ?? 'A removed category',
    })),
  };
}
