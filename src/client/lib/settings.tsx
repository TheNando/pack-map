import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  DEFAULT_APP_CONFIG,
  DEFAULT_PROJECT_UI_STATE,
  type AppConfig,
  type AppSettingsResponse,
  type ProjectUiState,
  type UpdateAppSettingsRequest,
} from "./types";

type SettingsContextValue = {
  config: AppConfig;
  error: Error | null;
  isLoading: boolean;
  isSaving: boolean;
  projectPath?: string;
  uiState: ProjectUiState;
  updateConfig: (config: AppConfig) => Promise<void>;
  updateUiState: (patch: Partial<ProjectUiState>) => void;
};

const SettingsContext = createContext<SettingsContextValue | null>(null);

function toSettingsKey(value: unknown) {
  return JSON.stringify(value);
}

async function fetchAppSettings(): Promise<AppSettingsResponse> {
  const response = await fetch("/api/settings");

  if (!response.ok) {
    throw new Error(`Failed to load settings: ${response.status}`);
  }

  return response.json();
}

async function saveAppSettings(
  update: UpdateAppSettingsRequest,
): Promise<AppSettingsResponse> {
  const response = await fetch("/api/settings", {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(update),
  });

  if (!response.ok) {
    throw new Error(`Failed to save settings: ${response.status}`);
  }

  return response.json();
}

function useSettingsState(): SettingsContextValue {
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: ["settings"],
    queryFn: fetchAppSettings,
    staleTime: Infinity,
    refetchOnWindowFocus: false,
  });
  const [uiState, setUiState] = useState(DEFAULT_PROJECT_UI_STATE);
  const hydratedProjectPathRef = useRef<string | undefined>(undefined);
  const lastPersistedUiStateRef = useRef(DEFAULT_PROJECT_UI_STATE);
  const saveTimerRef = useRef<number | undefined>(undefined);
  const mutation = useMutation({
    mutationFn: saveAppSettings,
    onSuccess(data) {
      queryClient.setQueryData(["settings"], data);
      lastPersistedUiStateRef.current = data.uiState;
    },
  });

  useEffect(() => {
    if (!query.data) {
      return;
    }

    if (hydratedProjectPathRef.current === query.data.projectPath) {
      return;
    }

    hydratedProjectPathRef.current = query.data.projectPath;
    setUiState(query.data.uiState);
    lastPersistedUiStateRef.current = query.data.uiState;
  }, [query.data]);

  useEffect(() => {
    if (!query.data) {
      return;
    }

    if (
      toSettingsKey(uiState) === toSettingsKey(lastPersistedUiStateRef.current)
    ) {
      return;
    }

    window.clearTimeout(saveTimerRef.current);
    saveTimerRef.current = window.setTimeout(() => {
      mutation.mutate({ uiState });
    }, 250);

    return () => {
      window.clearTimeout(saveTimerRef.current);
    };
  }, [mutation, query.data, uiState]);

  return useMemo(
    () => ({
      config: query.data?.config ?? DEFAULT_APP_CONFIG,
      error: query.error ?? null,
      isLoading: query.isLoading,
      isSaving: mutation.isPending,
      projectPath: query.data?.projectPath,
      uiState,
      async updateConfig(config: AppConfig) {
        const nextSettings = await mutation.mutateAsync({ config });
        queryClient.setQueryData(["settings"], nextSettings);
      },
      updateUiState(patch: Partial<ProjectUiState>) {
        setUiState((current) => ({ ...current, ...patch }));
      },
    }),
    [mutation, query.data, query.error, query.isLoading, queryClient, uiState],
  );
}

export function SettingsProvider({ children }: { children: ReactNode }) {
  const value = useSettingsState();
  return (
    <SettingsContext.Provider value={value}>
      {children}
    </SettingsContext.Provider>
  );
}

export function useAppSettings() {
  const context = useContext(SettingsContext);

  if (!context) {
    throw new Error("useAppSettings must be used within SettingsProvider");
  }

  return context;
}
