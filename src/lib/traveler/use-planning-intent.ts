import { useCallback, useMemo, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "@/lib/toast";
import { friendlyError } from "@/lib/ui/friendly-error";
import { useAnonymousTrip } from "./anonymous-draft";
import {
  getMyActivePlan,
  savePlanningIntent,
  type TravelPlanWithItems,
} from "./travel-plans.functions";
import { readPlanningIntent, type PlanningIntent } from "./planning-intent";
import { useHidesTravelerSurfaces } from "@/lib/profile-mode/use-profile-mode";

/** One editable intent on the existing anonymous draft or the account's active plan. */
export function usePlanningIntent() {
  const { user } = useAuth();
  const hidesTraveler = useHidesTravelerSurfaces();
  const anon = useAnonymousTrip();
  const fetch = useServerFn(getMyActivePlan);
  const save = useServerFn(savePlanningIntent);
  const qc = useQueryClient();
  const queryKey = useMemo(() => ["traveler", "active-plan", user?.id], [user?.id]);
  const query = useQuery({
    queryKey,
    queryFn: () => fetch(),
    enabled: Boolean(user) && !hidesTraveler,
    staleTime: 30_000,
  });
  const scope = user ? `${user.id}:${query.data?.plan.id ?? "empty"}` : "anonymous";
  const [optimistic, setOptimistic] = useState<{ scope: string; intent: PlanningIntent } | null>(
    null,
  );
  const intent = hidesTraveler
    ? null
    : optimistic?.scope === scope
      ? optimistic.intent
      : user
        ? readPlanningIntent(query.data?.plan.meta)
        : (anon.trip?.planningIntent ?? null);
  const current = useRef(intent);
  current.current = intent;
  const queue = useRef(Promise.resolve(true));
  const setAnonymousIntent = anon.setPlanningIntent;
  const updateIntent = useCallback(
    (updater: (previous: PlanningIntent) => PlanningIntent) => {
      if (hidesTraveler) return Promise.resolve(false);
      if (user && !query.data?.plan.id) {
        toast.error("Agrega primero una opción a Mi Viaje para guardar tus preferencias.");
        return Promise.resolve(false);
      }
      const next = updater(current.current ?? { marked: {}, notes: [] });
      current.current = next;
      setOptimistic({ scope, intent: next });
      const planId = query.data?.plan.id;
      queue.current = queue.current.then(async () => {
        try {
          if (user && planId) {
            await save({ data: { planId, intent: next } });
            qc.setQueryData(queryKey, (old: TravelPlanWithItems | undefined) =>
              old
                ? {
                    ...old,
                    plan: {
                      ...old.plan,
                      meta: { ...(old.plan.meta as object), planning_intent: next },
                    },
                  }
                : old,
            );
          } else await setAnonymousIntent(next);
          setOptimistic((previous) => (previous?.intent === next ? null : previous));
          return true;
        } catch (error) {
          toast.error(friendlyError(error, "No se guardaron tus preferencias. Intenta de nuevo."));
          return false;
        }
      });
      return queue.current;
    },
    [scope, user, query.data, save, qc, setAnonymousIntent, queryKey, hidesTraveler],
  );
  return {
    intent,
    updateIntent,
    ready: user
      ? !query.isPending && !query.isError
      : anon.status !== "loading" && anon.status !== "idle",
  };
}
