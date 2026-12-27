// Stands in for src/lib/api.ts in the UI harness. Every function is typed after the real one, so a
// change of the API client that is not mirrored here fails `pnpm lint`.
import type * as Real from "../../src/lib/api";
import type { Activity, StoredTemplate } from "../../src/lib/api";

export { ApiError } from "../../src/lib/api";

const base = { averageWatts: null, averageCadence: null, averageHeartrate: null, calories: null };

const run: Activity = {
  ...base,
  id: 1,
  name: "Sunday long run",
  sportType: "Run",
  startDate: "2026-09-20T08:00:00Z",
  startUtc: "2026-09-20T06:00:00Z",
  distance: 21100,
  movingTime: 5400,
  elapsedTime: 5600,
  elevation: 250,
  averageSpeed: 3.9,
  averageHeartrate: 148,
  polyline: "ojfiHomvLod@~p@od@od@vQovAfw@od@nd@n}@od@~p@",
};

// A triathlon the day before, legs back to back: swim (no GPS), T1, bike, T2, run
const triathlon: Activity[] = [
  {
    ...base,
    id: 11,
    name: "Tri swim",
    sportType: "Swim",
    startDate: "2026-09-19T08:00:00Z",
    startUtc: "2026-09-19T06:00:00Z",
    distance: 1500,
    movingTime: 1800,
    elapsedTime: 1800,
    elevation: 0,
    averageSpeed: 0.83,
    polyline: null,
  },
  {
    ...base,
    id: 12,
    name: "T1",
    sportType: "Workout",
    startDate: "2026-09-19T08:30:00Z",
    startUtc: "2026-09-19T06:30:00Z",
    distance: 0,
    movingTime: 180,
    elapsedTime: 180,
    elevation: 0,
    averageSpeed: 0,
    polyline: null,
  },
  {
    ...base,
    id: 13,
    name: "Tri bike",
    sportType: "Ride",
    startDate: "2026-09-19T08:33:00Z",
    startUtc: "2026-09-19T06:33:00Z",
    distance: 40000,
    movingTime: 4200,
    elapsedTime: 4260,
    elevation: 180,
    averageSpeed: 9.5,
    averageWatts: 212.4,
    averageCadence: 87.6,
    polyline: "oqeiH_zvLohC~iA_jAohC~iA_nDnoB~p@~WnzD",
  },
  {
    ...base,
    id: 14,
    name: "T2",
    sportType: "Workout",
    startDate: "2026-09-19T09:44:00Z",
    startUtc: "2026-09-19T07:44:00Z",
    distance: 0,
    movingTime: 90,
    elapsedTime: 90,
    elevation: 0,
    averageSpeed: 0,
    polyline: null,
  },
  {
    ...base,
    id: 15,
    name: "Tri run",
    sportType: "Run",
    startDate: "2026-09-19T09:46:00Z",
    startUtc: "2026-09-19T07:46:00Z",
    distance: 10000,
    movingTime: 2700,
    elapsedTime: 2700,
    elevation: 40,
    averageSpeed: 3.7,
    polyline: "oqeiH_zvL_q@od@g^o}@vj@od@nd@nhC",
  },
];

// Most recent first, like the worker
const activities = [run, ...[...triathlon].reverse()];

// ---------- Session: signed in, unless the page is opened with ?signed-out ----------
let signedIn = !new URLSearchParams(location.search).has("signed-out");

export const getSession: typeof Real.getSession = () => (signedIn ? "fake-session" : null);
export const hasPendingLogin: typeof Real.hasPendingLogin = () => false;
export const claimPendingLogin: typeof Real.claimPendingLogin = async () => false;
export const cancelPendingLogin: typeof Real.cancelPendingLogin = () => {};
export const startLogin: typeof Real.startLogin = () => {};
export const logout: typeof Real.logout = async () => {
  signedIn = false;
};
// No country: the UI stays in English, which the checks rely on
export const getMe: typeof Real.getMe = async () => ({ provider: "strava", country: null });

// ---------- Activities ----------
export const listActivities: typeof Real.listActivities = (page = 1) => ({
  cached: null,
  fresh: Promise.resolve(page === 1 ? activities : []),
});

export const getActivity: typeof Real.getActivity = (id) => ({
  cached: null,
  fresh: Promise.resolve(activities.find((a) => a.id === id) ?? run),
});

// ---------- Personal templates, in memory ----------
let templates: StoredTemplate[] = [];
let nextTemplateId = 1;

export const listTemplates: typeof Real.listTemplates = <T>() => ({
  cached: null,
  fresh: Promise.resolve([...templates] as StoredTemplate<T>[]),
});

export const createTemplate: typeof Real.createTemplate = async (name, options) => {
  const created = { id: `t${nextTemplateId++}`, name, options };
  templates = [...templates, created];
  return created;
};

export const deleteTemplate: typeof Real.deleteTemplate = async (id) => {
  templates = templates.filter((t) => t.id !== id);
};
