import { formatIndianCurrency } from "@/lib/format";

export function formatInr(amount: number): string {
  return formatIndianCurrency(amount).replace(/\.00$/, "");
}

export function statusTone(status: string): string {
  switch (status) {
    case "Approved":
    case "Verified":
    case "Published":
    case "Active":
    case "Paid":
    case "Resolved":
    case "Seat Confirmed":
    case "Completed":
    case "Shortlisted":
    case "Interview Scheduled":
    case "Responded":
      return "text-[var(--ycs-color-success)]";
    case "Pending Review":
    case "In Review":
    case "In Progress":
    case "Onboarding":
    case "Draft":
    case "Paused":
    case "Enquiry Logged":
    case "Rescheduled":
    case "Recruiter Screening":
      return "text-[var(--ycs-color-warning)]";
    case "Withdrawn":
    case "Closed":
    case "Overdue":
    case "Cancelled":
      return "text-[var(--ycs-color-danger)]";
    default:
      return "text-[var(--ycs-color-info)]";
  }
}
