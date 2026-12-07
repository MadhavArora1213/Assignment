import * as nominationService from '../services/nomination.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';

/** POST /api/nominations — every business rule lives in the service. */
export const create = asyncHandler(async (req, res) => {
  const nomination = await nominationService.createSubmission(req.user, req.body);

  const shaped = await nomination.populate([
    { path: 'award', select: 'title slug' },
    { path: 'user', select: 'name email' },
  ]);

  res.status(201).json({
    success: true,
    data: {
      _id: shaped._id,
      nominationId: shaped.nominationId,
      status: shaped.status,
      award: shaped.award,
      nominationType: shaped.nominationType,
      nomineeName: shaped.nomineeName,
      ageGroup: shaped.ageGroup,
      guardian: shaped.guardian,
      mobile: shaped.mobile,
      email: shaped.email,
      socialUrl: shaped.socialUrl,
      bio: shaped.bio,
      submittedBy: { name: shaped.user.name, email: shaped.user.email },
      createdAt: shaped.createdAt,
    },
  });
});

/** GET /api/nominations/me — includes the user's category quota. */
export const listMine = asyncHandler(async (req, res) => {
  const [nominations, usage] = await Promise.all([
    nominationService.listOwn(req.user),
    nominationService.categoryUsage(req.user),
  ]);
  res.status(200).json({ success: true, data: nominations, meta: { usage } });
});
