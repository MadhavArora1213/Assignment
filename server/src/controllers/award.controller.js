import { Award } from '../models/Award.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { conflict, notFound } from '../utils/ApiError.js';

/**
 * Builds a search regex (escaped, case-insensitive) over the textual fields.
 */
const searchFilter = (search) => {
  if (!search) return {};
  const rx = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
  return { $or: [{ title: rx }, { description: rx }, { eligibilityCriteria: rx }] };
};

const paginationMeta = (page, limit, total) => ({
  page,
  limit,
  total,
  pages: Math.max(1, Math.ceil(total / limit)),
});

/** GET /api/awards — public catalogue: active categories only. */
export const listPublic = asyncHandler(async (req, res) => {
  const { page, limit, search, ageGroup } = req.query;

  const filter = { isActive: true, ...searchFilter(search) };
  if (ageGroup) filter.ageGroups = ageGroup;

  const [total, awards] = await Promise.all([
    Award.countDocuments(filter),
    Award.find(filter)
      .sort({ title: 1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
  ]);

  res.status(200).json({ success: true, data: awards, meta: paginationMeta(page, limit, total) });
});

/** POST /api/admin/awards */
export const create = asyncHandler(async (req, res) => {
  const { title, description, eligibilityCriteria, ageGroups, isActive } = req.body;

  // Slug derivation with conflict check (unique index as backstop).
  let slug = Award.slugify(title);
  if (await Award.exists({ slug })) {
    throw conflict('DUPLICATE_KEY', 'An award with a similar title already exists.');
  }

  const award = await Award.create({
    title,
    slug,
    description,
    eligibilityCriteria,
    ageGroups,
    isActive,
    createdBy: req.user.id,
  });

  res.status(201).json({ success: true, data: award });
});

/** GET /api/admin/awards — includes inactive, searchable, paginated. */
export const listAdmin = asyncHandler(async (req, res) => {
  const { page, limit, search } = req.query;

  const filter = searchFilter(search);
  const [total, awards] = await Promise.all([
    Award.countDocuments(filter),
    Award.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
  ]);

  res.status(200).json({ success: true, data: awards, meta: paginationMeta(page, limit, total) });
});

/** GET /api/admin/awards/:id — feeds the edit form. */
export const getAdmin = asyncHandler(async (req, res) => {
  const award = await Award.findById(req.params.id).lean();
  if (!award) throw notFound('AWARD_NOT_FOUND', 'That award category does not exist.');
  res.status(200).json({ success: true, data: award });
});

/** PATCH /api/admin/awards/:id — edit + activate/deactivate. */
export const update = asyncHandler(async (req, res) => {
  const award = await Award.findById(req.params.id);
  if (!award) throw notFound('AWARD_NOT_FOUND', 'That award category does not exist.');

  const { title, description, eligibilityCriteria, ageGroups, isActive } = req.body;

  if (title && title !== award.title) {
    const slug = Award.slugify(title);
    if (await Award.exists({ slug, _id: { $ne: award._id } })) {
      throw conflict('DUPLICATE_KEY', 'An award with a similar title already exists.');
    }
    award.title = title;
    award.slug = slug;
  }
  if (description !== undefined) award.description = description;
  if (eligibilityCriteria !== undefined) award.eligibilityCriteria = eligibilityCriteria;
  if (ageGroups !== undefined) award.ageGroups = ageGroups;
  if (isActive !== undefined) award.isActive = isActive;

  await award.save();
  res.status(200).json({ success: true, data: award });
});
