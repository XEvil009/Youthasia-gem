"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import {
  INITIAL_APPLICATIONS,
  INITIAL_EMPLOYER_REQUIREMENTS,
  INITIAL_ENQUIRIES,
} from "@/modules/platform/data";
import type {
  ApplicationStage,
  EmployerRequirementRecord,
  EnquiryRecord,
  EnquiryStatus,
  JobApplicationRecord,
  RequirementReviewStatus,
} from "@/modules/platform/types";

export interface CandidateProfileDraft {
  fullName: string;
  email: string;
  phone: string;
  city: string;
  headline: string;
  experienceYears: string;
  preferredWorkMode: string;
  cvReady: boolean;
}

interface WorkspaceStoreValue {
  savedJobIds: string[];
  toggleSavedJob: (jobId: string) => void;
  candidateProfile: CandidateProfileDraft;
  updateCandidateProfile: (next: CandidateProfileDraft) => void;
  enquiries: EnquiryRecord[];
  applications: JobApplicationRecord[];
  requirements: EmployerRequirementRecord[];
  addEnquiryRecord: (record: EnquiryRecord) => void;
  addApplicationRecord: (record: JobApplicationRecord) => void;
  addRequirementRecord: (record: EmployerRequirementRecord) => void;
  setApplicationStage: (id: string, stage: ApplicationStage) => Promise<void>;
  setEnquiryStatus: (id: string, status: EnquiryStatus) => Promise<void>;
  setRequirementStatus: (id: string, status: RequirementReviewStatus) => Promise<void>;
  isHydrated: boolean;
}

const WorkspaceStoreContext = createContext<WorkspaceStoreValue | null>(null);

const SAVED_JOBS_KEY = "ycs_saved_jobs_v2";
const PROFILE_KEY = "ycs_candidate_profile_v2";
const ENQUIRIES_KEY = "ycs_enquiries_v2";
const APPLICATIONS_KEY = "ycs_applications_v2";
const REQUIREMENTS_KEY = "ycs_requirements_v2";

const DEFAULT_PROFILE: CandidateProfileDraft = {
  fullName: "Arjun Mukherjee",
  email: "arjun.m@example.org",
  phone: "+91 98300 00412",
  city: "Kolkata, West Bengal",
  headline: "Senior TypeScript & Enterprise Web Engineer",
  experienceYears: "6 years",
  preferredWorkMode: "Hybrid",
  cvReady: true,
};

function mergeById<T extends { id: string }>(primary: T[], secondary: T[]): T[] {
  const seen = new Set(primary.map((item) => item.id));
  const merged = [...primary];
  for (const item of secondary) {
    if (!seen.has(item.id)) {
      seen.add(item.id);
      merged.push(item);
    }
  }
  return merged;
}

export function WorkspaceStoreProvider({ children }: { children: ReactNode }) {
  const [savedJobIds, setSavedJobIds] = useState<string[]>(["job-001", "job-003"]);
  const [candidateProfile, setCandidateProfile] =
    useState<CandidateProfileDraft>(DEFAULT_PROFILE);
  const [enquiries, setEnquiries] = useState<EnquiryRecord[]>([...INITIAL_ENQUIRIES]);
  const [applications, setApplications] = useState<JobApplicationRecord[]>([
    ...INITIAL_APPLICATIONS,
  ]);
  const [requirements, setRequirements] = useState<EmployerRequirementRecord[]>([
    ...INITIAL_EMPLOYER_REQUIREMENTS,
  ]);
  const [isHydrated, setIsHydrated] = useState(false);

  useEffect(() => {
    let active = true;

    const loadInitial = async () => {
      try {
        const storedSaved = window.localStorage.getItem(SAVED_JOBS_KEY);
        if (storedSaved) {
          const parsed = JSON.parse(storedSaved);
          if (Array.isArray(parsed)) setSavedJobIds(parsed);
        }
        const storedProfile = window.localStorage.getItem(PROFILE_KEY);
        if (storedProfile) {
          const parsed = JSON.parse(storedProfile);
          if (parsed && typeof parsed.fullName === "string") {
            setCandidateProfile(parsed);
          }
        }
      } catch {
        // Ignore invalid localStorage
      }

      try {
        const [enqRes, appRes, reqRes] = await Promise.all([
          fetch("/api/enquiries"),
          fetch("/api/applications"),
          fetch("/api/employer-requirements"),
        ]);

        if (!active) return;

        if (enqRes.ok) {
          const data = (await enqRes.json()) as { enquiries?: EnquiryRecord[] };
          if (Array.isArray(data.enquiries)) {
            const localRaw = window.localStorage.getItem(ENQUIRIES_KEY);
            const localList: EnquiryRecord[] = localRaw ? JSON.parse(localRaw) : [];
            setEnquiries(mergeById(data.enquiries, localList));
          }
        }
        if (appRes.ok) {
          const data = (await appRes.json()) as {
            applications?: JobApplicationRecord[];
          };
          if (Array.isArray(data.applications)) {
            const localRaw = window.localStorage.getItem(APPLICATIONS_KEY);
            const localList: JobApplicationRecord[] = localRaw
              ? JSON.parse(localRaw)
              : [];
            setApplications(mergeById(data.applications, localList));
          }
        }
        if (reqRes.ok) {
          const data = (await reqRes.json()) as {
            requirements?: EmployerRequirementRecord[];
          };
          if (Array.isArray(data.requirements)) {
            const localRaw = window.localStorage.getItem(REQUIREMENTS_KEY);
            const localList: EmployerRequirementRecord[] = localRaw
              ? JSON.parse(localRaw)
              : [];
            setRequirements(mergeById(data.requirements, localList));
          }
        }
      } catch {
        // Keep seeded state if offline
      } finally {
        if (active) setIsHydrated(true);
      }
    };

    void loadInitial();
    return () => {
      active = false;
    };
  }, []);

  const toggleSavedJob = useCallback((jobId: string) => {
    setSavedJobIds((prev) => {
      const next = prev.includes(jobId)
        ? prev.filter((id) => id !== jobId)
        : [jobId, ...prev];
      try {
        window.localStorage.setItem(SAVED_JOBS_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage write error
      }
      return next;
    });
  }, []);

  const updateCandidateProfile = useCallback((next: CandidateProfileDraft) => {
    setCandidateProfile(next);
    try {
      window.localStorage.setItem(PROFILE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage write error
    }
  }, []);

  const addEnquiryRecord = useCallback((record: EnquiryRecord) => {
    setEnquiries((prev) => {
      const next = [record, ...prev];
      try {
        window.localStorage.setItem(ENQUIRIES_KEY, JSON.stringify(next));
      } catch {
        // Ignore
      }
      return next;
    });
  }, []);

  const addApplicationRecord = useCallback((record: JobApplicationRecord) => {
    setApplications((prev) => {
      const next = [record, ...prev];
      try {
        window.localStorage.setItem(APPLICATIONS_KEY, JSON.stringify(next));
      } catch {
        // Ignore
      }
      return next;
    });
  }, []);

  const addRequirementRecord = useCallback((record: EmployerRequirementRecord) => {
    setRequirements((prev) => {
      const next = [record, ...prev];
      try {
        window.localStorage.setItem(REQUIREMENTS_KEY, JSON.stringify(next));
      } catch {
        // Ignore
      }
      return next;
    });
  }, []);

  const setApplicationStage = useCallback(
    async (id: string, stage: ApplicationStage) => {
      setApplications((prev) => {
        const next = prev.map((item) =>
          item.id === id ? { ...item, stage } : item,
        );
        try {
          window.localStorage.setItem(APPLICATIONS_KEY, JSON.stringify(next));
        } catch {
          // Ignore
        }
        return next;
      });

      await fetch("/api/applications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, stage }),
      }).catch(() => undefined);
    },
    [],
  );

  const setEnquiryStatus = useCallback(
    async (id: string, status: EnquiryStatus) => {
      setEnquiries((prev) => {
        const next = prev.map((item) =>
          item.id === id ? { ...item, status } : item,
        );
        try {
          window.localStorage.setItem(ENQUIRIES_KEY, JSON.stringify(next));
        } catch {
          // Ignore
        }
        return next;
      });

      await fetch("/api/enquiries", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status }),
      }).catch(() => undefined);
    },
    [],
  );

  const setRequirementStatus = useCallback(
    async (id: string, status: RequirementReviewStatus) => {
      setRequirements((prev) => {
        const next = prev.map((item) =>
          item.id === id ? { ...item, status } : item,
        );
        try {
          window.localStorage.setItem(REQUIREMENTS_KEY, JSON.stringify(next));
        } catch {
          // Ignore
        }
        return next;
      });

      await fetch("/api/employer-requirements", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status }),
      }).catch(() => undefined);
    },
    [],
  );

  return (
    <WorkspaceStoreContext.Provider
      value={{
        savedJobIds,
        toggleSavedJob,
        candidateProfile,
        updateCandidateProfile,
        enquiries,
        applications,
        requirements,
        addEnquiryRecord,
        addApplicationRecord,
        addRequirementRecord,
        setApplicationStage,
        setEnquiryStatus,
        setRequirementStatus,
        isHydrated,
      }}
    >
      {children}
    </WorkspaceStoreContext.Provider>
  );
}

export function useWorkspaceStore() {
  const ctx = useContext(WorkspaceStoreContext);
  if (!ctx) {
    throw new Error("useWorkspaceStore must be used inside WorkspaceStoreProvider");
  }
  return ctx;
}
