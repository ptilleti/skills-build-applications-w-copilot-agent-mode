import { Activity, Team, User, Workout } from '../models/index.js';

export async function listActivities() {
  return Activity.find().lean();
}

export async function createActivity(input: unknown) {
  const invalid = (message: string) => Object.assign(new Error(message), { status: 400 });
  if (typeof input !== 'object' || input === null || Array.isArray(input)) {
    throw invalid('Activity details are required');
  }

  const { userId, teamId, type, minutes } = input as Record<string, unknown>;
  if (
    typeof userId !== 'string' ||
    !/^[a-f\d]{24}$/i.test(userId) ||
    typeof teamId !== 'string' ||
    !/^[a-f\d]{24}$/i.test(teamId) ||
    typeof type !== 'string' ||
    type.trim().length === 0 ||
    typeof minutes !== 'number' ||
    !Number.isFinite(minutes) ||
    minutes <= 0
  ) {
    throw invalid('Activity requires valid userId, teamId, type, and positive minutes');
  }

  const [user, team] = await Promise.all([User.findById(userId), Team.findById(teamId)]);
  if (!user || !team) {
    throw Object.assign(new Error('Activity user or team was not found'), { status: 404 });
  }

  return Activity.create({
    user: userId,
    team: teamId,
    type: type.trim(),
    minutes,
    points: Math.max(1, Math.round(minutes)),
    occurredAt: new Date(),
  });
}

export async function listTeams() {
  return Team.find().lean();
}

export async function createTeam(input: unknown) {
  const invalid = (message: string) => Object.assign(new Error(message), { status: 400 });
  if (typeof input !== 'object' || input === null || Array.isArray(input)) {
    throw invalid('Team details are required');
  }

  const { name, mascot, members = [] } = input as Record<string, unknown>;
  if (
    typeof name !== 'string' ||
    name.trim().length === 0 ||
    typeof mascot !== 'string' ||
    mascot.trim().length === 0 ||
    !Array.isArray(members) ||
    members.some((member) => typeof member !== 'string' || !/^[a-f\d]{24}$/i.test(member))
  ) {
    throw invalid('Team requires a name, mascot, and valid member IDs');
  }

  const memberIds = [...new Set(members as string[])];
  if (await User.countDocuments({ _id: { $in: memberIds } }) !== memberIds.length) {
    throw Object.assign(new Error('One or more team members were not found'), { status: 404 });
  }

  return Team.create({ name: name.trim(), mascot: mascot.trim(), members: memberIds });
}

export async function getLeaderboard() {
  const [teams, pointTotals] = await Promise.all([
    Team.find().lean(),
    Activity.aggregate<{ _id: unknown; totalPoints: number }>([
      { $group: { _id: '$team', totalPoints: { $sum: '$points' } } },
    ]),
  ]);
  const pointsByTeam = new Map(pointTotals.map(({ _id, totalPoints }) => [String(_id), totalPoints]));
  return teams
    .map((team) => ({ teamName: team.name, totalPoints: pointsByTeam.get(String(team._id)) ?? 0 }))
    .sort((left, right) => right.totalPoints - left.totalPoints || left.teamName.localeCompare(right.teamName))
    .map((entry, index) => ({ ...entry, rank: index + 1 }));
}

export async function suggestWorkouts(userEmail: string) {
  const user = await User.findOne({ email: userEmail }).lean();
  if (!user) {
    throw Object.assign(new Error('User was not found'), { status: 404 });
  }

  const [activities, workouts] = await Promise.all([
    Activity.find({ user: user._id }).sort({ occurredAt: -1 }).lean(),
    Workout.find().lean(),
  ]);
  const focusForActivity = (type: string) => {
    const normalized = type.toLowerCase();
    if (['run', 'cycle', 'walk'].includes(normalized)) return 'endurance';
    if (normalized === 'strength') return 'strength';
    return normalized;
  };
  const activityFocuses = activities.map(({ type }) => focusForActivity(type));
  const goal = user.fitnessGoal.toLowerCase();

  return workouts
    .map((workout) => {
      const focus = workout.focus.toLowerCase();
      const goalMatch = focus === goal;
      const matchingActivities = activityFocuses.filter((activityFocus) => activityFocus === focus).length;
      const reasons = [
        ...(goalMatch ? [`your ${user.fitnessGoal} goal`] : []),
        ...(matchingActivities > 0 ? [`your ${activities.filter((activity) => focusForActivity(activity.type) === focus).map(({ type }) => type).join(', ')} activity pattern`] : []),
      ];
      return {
        ...workout,
        score: (goalMatch ? 1 : 0) + matchingActivities,
        reason: `Recommended for ${reasons.length > 0 ? reasons.join(' and ') : 'your activity profile'}.`,
      };
    })
    .filter((workout) => workout.score > 0)
    .sort((left, right) => right.score - left.score || left.title.localeCompare(right.title))
    .map(({ score: _score, ...workout }) => workout);
}

export { User };
