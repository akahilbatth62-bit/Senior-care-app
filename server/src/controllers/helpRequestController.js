const { HelpRequest, Proposal, Booking } = require('../models');
const ApiError = require('../utils/ApiError');
const { ROLES, BOOKING_STATUS } = require('../config/constants');
const { todayString } = require('../utils/time');

/** POST /api/help-requests – senior posts "help needed". */
async function create(req, res) {
  if (req.valid.body.date < todayString()) {
    throw ApiError.badRequest('The date cannot be in the past');
  }
  const request = await HelpRequest.create({ ...req.valid.body, senior: req.user._id });
  res.status(201).json({ helpRequest: request });
}

/**
 * GET /api/help-requests
 *  - seniors: their own requests (with proposal counts)
 *  - caregivers: open requests from today onward (optionally ?city=&service=), and whether
 *    they already sent a proposal
 */
async function list(req, res) {
  if (req.user.role === ROLES.SENIOR) {
    const requests = await HelpRequest.find({ senior: req.user._id }).sort({ date: 1 }).lean();
    const counts = await Proposal.aggregate([
      { $match: { helpRequest: { $in: requests.map((r) => r._id) } } },
      { $group: { _id: '$helpRequest', count: { $sum: 1 } } },
    ]);
    const byId = new Map(counts.map((c) => [c._id.toString(), c.count]));
    return res.json({
      helpRequests: requests.map((r) => ({ ...r, proposalCount: byId.get(r._id.toString()) || 0 })),
    });
  }

  const filter = { status: 'open', date: { $gte: todayString() } };
  if (typeof req.query.city === 'string' && req.query.city) {
    filter.city = new RegExp(`^${req.query.city.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i');
  }
  if (typeof req.query.service === 'string' && req.query.service)
    filter.service = req.query.service;

  const requests = await HelpRequest.find(filter)
    .sort({ date: 1 })
    .populate('senior', 'name city')
    .lean();
  const mine = await Proposal.find({
    caregiver: req.user._id,
    helpRequest: { $in: requests.map((r) => r._id) },
  }).select('helpRequest status');
  const myStatus = new Map(mine.map((p) => [p.helpRequest.toString(), p.status]));
  res.json({
    helpRequests: requests.map((r) => ({
      ...r,
      myProposalStatus: myStatus.get(r._id.toString()) || null,
    })),
  });
}

/** GET /api/help-requests/:id – the owner senior also sees all proposals. */
async function getById(req, res) {
  const request = await HelpRequest.findById(req.valid.params.id).populate('senior', 'name city');
  if (!request) throw ApiError.notFound('Request not found');

  const isOwner = request.senior._id.equals(req.user._id);
  if (!isOwner && req.user.role !== ROLES.CAREGIVER) throw ApiError.notFound('Request not found');

  const proposals = isOwner
    ? await Proposal.find({ helpRequest: request._id })
        .sort({ createdAt: 1 })
        .populate('caregiver', 'name city caregiver.ratingAverage caregiver.ratingCount')
    : await Proposal.find({ helpRequest: request._id, caregiver: req.user._id });

  res.json({ helpRequest: request, proposals });
}

/** PATCH /api/help-requests/:id/close – senior withdraws the request. */
async function close(req, res) {
  const request = await HelpRequest.findOne({ _id: req.valid.params.id, senior: req.user._id });
  if (!request) throw ApiError.notFound('Request not found');
  if (request.status !== 'open') throw ApiError.badRequest('Only open requests can be closed');
  request.status = 'closed';
  await request.save();
  await Proposal.updateMany(
    { helpRequest: request._id, status: 'pending' },
    { status: 'declined' },
  );
  res.json({ helpRequest: request });
}

/** POST /api/help-requests/:id/proposals – caregiver offers to help. */
async function propose(req, res) {
  const request = await HelpRequest.findById(req.valid.params.id);
  if (!request) throw ApiError.notFound('Request not found');
  if (request.status !== 'open') throw ApiError.badRequest('This request is no longer open');

  const exists = await Proposal.exists({ helpRequest: request._id, caregiver: req.user._id });
  if (exists) throw ApiError.conflict('You have already sent a proposal for this request');

  const proposal = await Proposal.create({
    ...req.valid.body,
    helpRequest: request._id,
    caregiver: req.user._id,
  });
  res.status(201).json({ proposal });
}

/**
 * PATCH /api/help-requests/:id/proposals/:proposalId { status }
 * Accepting a proposal: marks it accepted, declines the others, fills the request
 * and creates an ACCEPTED booking – so it appears on both people's schedules.
 */
async function decide(req, res) {
  const { id, proposalId } = req.valid.params;
  const { status } = req.valid.body;

  const request = await HelpRequest.findOne({ _id: id, senior: req.user._id });
  if (!request) throw ApiError.notFound('Request not found');
  if (request.status !== 'open') throw ApiError.badRequest('This request is no longer open');

  const proposal = await Proposal.findOne({ _id: proposalId, helpRequest: request._id });
  if (!proposal) throw ApiError.notFound('Proposal not found');
  if (proposal.status !== 'pending')
    throw ApiError.badRequest('This proposal was already answered');

  proposal.status = status;
  await proposal.save();

  let booking = null;
  if (status === 'accepted') {
    request.status = 'filled';
    await request.save();
    await Proposal.updateMany(
      { helpRequest: request._id, _id: { $ne: proposal._id }, status: 'pending' },
      { status: 'declined' },
    );
    booking = await Booking.create({
      senior: request.senior,
      caregiver: proposal.caregiver,
      service: request.service,
      date: request.date,
      startTime: request.startTime,
      endTime: request.endTime,
      notes: request.description,
      hourlyRate: proposal.hourlyRate,
      status: BOOKING_STATUS.ACCEPTED,
      helpRequest: request._id,
    });
  }
  res.json({ proposal, booking });
}

module.exports = { create, list, getById, close, propose, decide };
