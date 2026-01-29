const Token = require("../models/Token");
const Slot = require("../models/Slot");
const { TOKEN_PRIORITY, TOKEN_STATES } = require("../utils/constants");

function getPriorityForSource(source) {
  return TOKEN_PRIORITY[source] || TOKEN_PRIORITY.WALK_IN;
}

async function getActiveTokensForSlot(slotId) {
  return Token.find({
    slot: slotId,
    isActiveInSlot: true,
    state: { $in: [TOKEN_STATES.BOOKED, TOKEN_STATES.WAITLISTED] },
  }).sort({ createdAt: 1 });
}

async function allocateToken({
  patientName,
  doctorId,
  slotId,
  source,
  isEmergency = false,
}) {
  const slot = await Slot.findById(slotId).populate("doctor");
  if (!slot) {
    throw new Error("Slot not found");
  }

  const priority = getPriorityForSource(source);
  const activeTokens = await getActiveTokensForSlot(slotId);

  const bookedTokens = activeTokens.filter(
    (t) => t.state === TOKEN_STATES.BOOKED,
  );
  const waitlistTokens = activeTokens.filter(
    (t) => t.state === TOKEN_STATES.WAITLISTED,
  );

  console.log("--- Allocation Request ---");
  console.log("Doctor:", slot.doctor.name, "| Slot:", slot.timeRange);
  console.log("New token source:", source, "| priority:", priority);
  console.log(
    "Current booked count:",
    bookedTokens.length,
    "/",
    slot.maxCapacity,
  );

  if (bookedTokens.length < slot.maxCapacity) {
    const sequenceNumber = bookedTokens.length + 1;

    const newToken = await Token.create({
      patientName,
      source,
      priority,
      state: TOKEN_STATES.BOOKED,
      slot: slot._id,
      doctor: slot.doctor._id,
      sequenceNumber,
      isActiveInSlot: true,
    });

    console.log(
      "[ALLOCATE] Booked directly. Token ID:",
      newToken._id.toString(),
    );
    return { token: newToken, displacedToken: null, wasWaitlisted: false };
  }

  console.log("[ALLOCATE] Slot is full, checking for possible replacement...");

  const sortedBooked = [...bookedTokens].sort((a, b) => {
    if (a.priority !== b.priority) {
      return a.priority - b.priority;
    }
    return a.createdAt - b.createdAt;
  });

  const lowestPriorityToken = sortedBooked[0];

  if (!lowestPriorityToken || lowestPriorityToken.priority >= priority) {
    const newToken = await Token.create({
      patientName,
      source,
      priority,
      state: TOKEN_STATES.WAITLISTED,
      slot: slot._id,
      doctor: slot.doctor._id,
      sequenceNumber: bookedTokens.length + waitlistTokens.length + 1,
      isActiveInSlot: false,
    });

    console.log(
      "[ALLOCATE] No lower-priority token to replace. Added to WAITLIST. Token ID:",
      newToken._id.toString(),
    );
    return { token: newToken, displacedToken: null, wasWaitlisted: true };
  }

  console.log(
    "[ALLOCATE] Replacing lower-priority token",
    lowestPriorityToken._id.toString(),
    "with new token. Old priority:",
    lowestPriorityToken.priority,
    "New priority:",
    priority,
  );

  lowestPriorityToken.state = TOKEN_STATES.WAITLISTED;
  lowestPriorityToken.isActiveInSlot = false;
  await lowestPriorityToken.save();

  const newToken = await Token.create({
    patientName,
    source,
    priority,
    state: TOKEN_STATES.BOOKED,
    slot: slot._id,
    doctor: slot.doctor._id,
    sequenceNumber: lowestPriorityToken.sequenceNumber,
    isActiveInSlot: true,
  });
  return {
    token: newToken,
    displacedToken: lowestPriorityToken,
    wasWaitlisted: false,
  };
}

async function promoteWaitlist(slotId) {
  const slot = await Slot.findById(slotId).populate("doctor");
  if (!slot) {
    throw new Error("Slot not found");
  }

  const activeTokens = await getActiveTokensForSlot(slotId);
  const bookedTokens = activeTokens.filter(
    (t) => t.state === TOKEN_STATES.BOOKED,
  );
  const waitlistTokens = activeTokens.filter(
    (t) => t.state === TOKEN_STATES.WAITLISTED,
  );

  if (bookedTokens.length >= slot.maxCapacity || waitlistTokens.length === 0) {
    console.log("[PROMOTE] No capacity or empty waitlist. Nothing to promote.");
    return null;
  }

  const sortedWaitlist = [...waitlistTokens].sort((a, b) => {
    if (a.priority !== b.priority) {
      return b.priority - a.priority;
    }
    return a.createdAt - b.createdAt;
  });

  const tokenToPromote = sortedWaitlist[0];
  tokenToPromote.state = TOKEN_STATES.BOOKED;
  tokenToPromote.isActiveInSlot = true;
  tokenToPromote.sequenceNumber = bookedTokens.length + 1;
  await tokenToPromote.save();

  console.log(
    "[PROMOTE] Promoted waitlist token to BOOKED. Token ID:",
    tokenToPromote._id.toString(),
    "| priority:",
    tokenToPromote.priority,
  );

  return tokenToPromote;
}

async function cancelToken(tokenId) {
  const token = await Token.findById(tokenId);
  if (!token) {
    throw new Error("Token not found");
  }

  token.state = TOKEN_STATES.CANCELLED;
  token.isActiveInSlot = false;
  await token.save();

  console.log("[CANCEL] Token cancelled:", token._id.toString());
  const promoted = await promoteWaitlist(token.slot);

  return { cancelledToken: token, promotedToken: promoted };
}

async function markNoShow(tokenId) {
  const token = await Token.findById(tokenId);
  if (!token) {
    throw new Error("Token not found");
  }

  token.state = TOKEN_STATES.NO_SHOW;
  token.isActiveInSlot = false;
  await token.save();

  console.log("[NO_SHOW] Marked token as NO_SHOW:", token._id.toString());
  const promoted = await promoteWaitlist(token.slot);

  return { noShowToken: token, promotedToken: promoted };
}

module.exports = {
  allocateToken,
  promoteWaitlist,
  cancelToken,
  markNoShow,
  getPriorityForSource,
};
