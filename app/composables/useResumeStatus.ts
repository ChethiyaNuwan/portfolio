// Whether /resume.json is published and up to date, shared by the admin's menu (a mark on CV) and the CV tab.
export interface ResumeStatus {
  built: boolean;
  upToDate: boolean;
  builtAt: number | null;
}

export function useResumeStatus() {
  const status = useState<ResumeStatus | null>("resume-status", () => null);
  const { api } = useAdminApi();
  const refresh = async () => {
    try {
      status.value = await api<ResumeStatus>("/api/admin/resume");
    } catch {
      // the mark is a hint only
    }
  };
  const build = async () => (status.value = await api<ResumeStatus>("/api/admin/resume", { method: "POST" }));
  return { status, refresh, build };
}
