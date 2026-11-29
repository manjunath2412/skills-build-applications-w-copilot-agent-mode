import { Activity, Team, User, Workout } from '../models/index.js';
import mongoose from 'mongoose';

function clientError(message: string, status = 400) {
  return Object.assign(new Error(message), { status });
}

export async function listActivities() {
  return Activity.find().lean();
}

export async function createActivity(input: unknown) {
  if (!input || typeof input !== 'object') {
    throw clientError('Activity input is required');
  }

  const { userId, teamId, type, minutes } = input as {
    userId?: unknown;
    teamId?: unknown;
    type?: unknown;
    minutes?: unknown;
  };

  if (
    typeof userId !== 'string'
    || typeof teamId !== 'string'
    || typeof type !== 'string'
    || !type.trim()
    || typeof minutes !== 'number'
    || !Number.isFinite(minutes)
    || minutes <= 0
  ) {
    throw clientError('A valid userId, teamId, activity type, and positive minutes are required');
  }

  if (
    !mongoose.isValidObjectId(userId)
    || !mongoose.isValidObjectId(teamId)
  ) {
    throw clientError('Invalid user or team ID');
  }

  const [user, team] = await Promise.all([
    User.findById(userId).select('_id').lean(),
    Team.findById(teamId).select('_id').lean(),
  ]);
  if (!user || !team) {
    throw clientError('User or team not found', 404);
  }

  const activity = await Activity.create({
    user: user._id,
    team: team._id,
    type: type.trim(),
    minutes,
    points: minutes,
    occurredAt: new Date(),
  });
  return activity.toObject();
}

export async function listTeams() {
  return Team.find().lean();
}

export async function createTeam(input: unknown) {
  if (!input || typeof input !== 'object') {
    throw clientError('Team input is required');
  }

  const { name, mascot, members } = input as {
    name?: unknown;
    mascot?: unknown;
    members?: unknown;
  };

  if (typeof name !== 'string' || !name.trim()) {
    throw clientError('A team name is required');
  }
  if (typeof mascot !== 'string' || !mascot.trim()) {
    throw clientError('A team mascot is required');
  }

  let memberIds: mongoose.Types.ObjectId[] = [];
  if (members !== undefined) {
    if (!Array.isArray(members)) {
      throw clientError('Team members must be an array');
    }
    if (members.some((member) => typeof member !== 'string' || !mongoose.isValidObjectId(member))) {
      throw clientError('Team members must contain valid IDs');
    }
    memberIds = (members as string[]).map((member) => new mongoose.Types.ObjectId(member));
  }

  if (memberIds.length > 0) {
    const existingMembers = await User.find({
      _id: { $in: memberIds },
    }).select('_id').lean();
    if (existingMembers.length !== new Set(memberIds.map((id) => id.toString())).size) {
      throw clientError('One or more team members do not exist', 404);
    }
  }

  const team = await Team.create({
    name: name.trim(),
    mascot: mascot.trim(),
    members: memberIds,
  });
  return team.toObject();
}

export async function getLeaderboard() {
  const totals = await Activity.aggregate([
    {
      $group: {
        _id: '$team',
        totalPoints: { $sum: '$points' },
      },
    },
    {
      $lookup: {
        from: 'teams',
        localField: '_id',
        foreignField: '_id',
        as: 'team',
      },
    },
    { $unwind: '$team' },
    {
      $project: {
        _id: 0,
        teamName: '$team.name',
        totalPoints: 1,
      },
    },
  ]);

  totals.sort((left, right) =>
    right.totalPoints - left.totalPoints
    || String(left.teamName).localeCompare(String(right.teamName)),
  );

  return totals.map((entry, index) => ({
    teamName: entry.teamName,
    totalPoints: entry.totalPoints,
    rank: index + 1,
  }));
}

export async function suggestWorkouts(userEmail: string) {
  if (typeof userEmail !== 'string' || !userEmail.trim()) {
    throw clientError('A user email is required', 404);
  }

  const email = decodeURIComponent(userEmail).trim();
  const user = await User.findOne({ email }).lean();
  if (!user) {
    throw clientError('User not found', 404);
  }

  const workouts = await Workout.find().lean();
  if (workouts.length === 0) {
    return [];
  }

  const recentActivities = await Activity.find({ user: user._id })
    .sort({ occurredAt: -1 })
    .limit(5)
    .lean();

  const activityTypes = new Set(recentActivities.map((activity) => activity.type));
  const preferredFocus =
    workouts.find((workout) => workout.focus === user.fitnessGoal)?.focus
    ?? recentActivities.find((activity) => workouts.some((workout) => workout.focus === activity.type))?.type
    ?? null;

  const ranked = [...workouts].sort((left, right) => {
    const leftScore =
      (left.focus === preferredFocus ? 2 : 0)
      + (activityTypes.has(left.focus) ? 1 : 0);
    const rightScore =
      (right.focus === preferredFocus ? 2 : 0)
      + (activityTypes.has(right.focus) ? 1 : 0);
    return rightScore - leftScore;
  });

  const first = ranked[0];
  let reason: string;
  if (first.focus === user.fitnessGoal) {
    reason = `Matches your ${user.fitnessGoal} fitness goal`;
  } else if (activityTypes.has(first.focus)) {
    reason = `Matches your recent ${first.focus} activity`;
  } else {
    reason = 'Recommended for your activity profile';
  }

  return ranked.map((workout, index) => ({
    ...workout,
    reason: index === 0 ? reason : 'Recommended for your activity profile',
  }));
}

export { User };
