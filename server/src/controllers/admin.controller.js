import { Nomination } from '../models/Nomination.js';
import { User } from '../models/User.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { badRequest, notFound } from '../utils/ApiError.js';

const paginationMeta = (page, limit, total) => ({
  page,
  limit,
  total,
  pages: Math.max(1, Math.ceil(total / limit)),
});

const nominationSearchFilter = (search) => {
  if (!search) return {};
  const rx = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
  return {
    $or: [{ nomineeName: rx }, { email: rx }, { mobile: rx }, { nominationId: rx }],
  };
};

/** GET /api/admin/dashboard — five real counts, no caching tricks. */
export const dashboard = asyncHandler(async (_req, res) => {
  const [totalUsers, totalNominations, pending, accepted, rejected] = await Promise.all([
    User.countDocuments({}),
    Nomination.countDocuments({}),
    Nomination.countDocuments({ status: 'pending' }),
    Nomination.countDocuments({ status: 'accepted' }),
    Nomination.countDocuments({ status: 'rejected' }),
  ]);

  res.status(200).json({
    success: true,
    data: { totalUsers, totalNominations, pendingNominations: pending, acceptedNominations: accepted, rejectedNominations: rejected },
  });
});

/** GET /api/admin/nominations — server-side pagination, search, filters. */
export const listNominations = asyncHandler(async (req, res) => {
  const { search, status, awardId, page, limit } = req.query;

  const filter = nominationSearchFilter(search);
  if (status) filter.status = status;
  if (awardId) filter.award = awardId;

  const [total, nominations] = await Promise.all([
    Nomination.countDocuments(filter),
    Nomination.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate('award', 'title slug')
      .populate('user', 'name email')
      .lean(),
  ]);

  res.status(200).json({ success: true, data: nominations, meta: paginationMeta(page, limit, total) });
});

/** GET /api/admin/nominations/:id — full nominee detail for review. */
export const getNomination = asyncHandler(async (req, res) => {
  const nomination = await Nomination.findById(req.params.id)
    .populate('award', 'title slug')
    .populate('user', 'name email')
    .lean();
  if (!nomination) throw notFound('NOT_FOUND', 'That nomination does not exist.');
  res.status(200).json({ success: true, data: nomination });
});

/** PATCH /api/admin/nominations/:id/status — accept or reject, remarks mandatory. */
export const updateStatus = asyncHandler(async (req, res) => {
  const { status, remarks } = req.body;

  const nomination = await Nomination.findById(req.params.id);
  if (!nomination) throw notFound('NOT_FOUND', 'That nomination does not exist.');

  if (nomination.status !== 'pending') {
    throw badRequest(
      'INVALID_STATUS_TRANSITION',
      `This nomination was already ${nomination.status}. Final decisions cannot be changed.`,
    );
  }

  nomination.status = status;
  nomination.remarks = remarks;
  nomination.reviewedBy = req.user.id;
  nomination.reviewedAt = new Date();
  await nomination.save();

  const shaped = await nomination.populate([
    { path: 'award', select: 'title slug' },
    { path: 'reviewedBy', select: 'name' },
  ]);

  res.status(200).json({ success: true, data: shaped });
});

/** GET /api/admin/users — paginated, searchable user directory. */
export const listUsers = asyncHandler(async (req, res) => {
  const { search, page, limit } = req.query;

  const filter = {};
  if (search) {
    const rx = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ name: rx }, { email: rx }];
  }

  const [total, users] = await Promise.all([
    User.countDocuments(filter),
    User.aggregate([
      { $match: filter },
      { $sort: { createdAt: -1 } },
      { $skip: (page - 1) * limit },
      { $limit: limit },
      {
        $lookup: {
          from: 'nominations',
          localField: '_id',
          foreignField: 'user',
          as: 'nominations',
        },
      },
      {
        $addFields: {
          nominationCount: { $size: '$nominations' },
          _id: { $toString: '$_id' },
        },
      },
      { $project: { name: 1, email: 1, role: 1, createdAt: 1, nominationCount: 1 } },
    ]),
  ]);

  res.status(200).json({ success: true, data: users, meta: paginationMeta(page, limit, total) });
});

/** GET /api/admin/users/:id — user record with every nomination they submitted. */
export const getUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id).lean();
  if (!user) throw notFound('NOT_FOUND', 'That user does not exist.');

  const nominations = await Nomination.find({ user: user._id })
    .sort({ createdAt: -1 })
    .populate('award', 'title slug')
    .lean();

  res.status(200).json({ success: true, data: { user, nominations } });
});
