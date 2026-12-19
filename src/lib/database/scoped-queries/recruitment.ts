import "server-only";

import { executeParameterizedSql, isDatabaseConfigured } from "@/lib/database/ycs-repository";
import { mapEnquiryRow, mapApplicationRow, mapRequirementRow, mapInterviewRow } from "./mappers";
import { dbResolveActiveEmployerOrgIds } from "./organizations";
import type { EmployerRequirementRecord, EnquiryRecord, InterviewRecord, JobApplicationRecord, SearchSessionScope } from "@/modules/platform/types";
/* ==================== SCOPED RECRUITMENT & ENQUIRIES ==================== */

export async function dbListEnquiries(): Promise<{
  configured: boolean;
  enquiries: EnquiryRecord[];
}> {
  if (!(await isDatabaseConfigured())) {
    return { configured: false, enquiries: [] };
  }
  const res = await executeParameterizedSql(
    `SELECT id, reference_code, name, email, phone, category, message,
            consent_accepted, status, created_at
     FROM private.ycs_enquiries
     ORDER BY created_at DESC`,
    [],
    { operation: "list_enquiries" },
  );
  return {
    configured: true,
    enquiries: res.ok ? res.rows.map(mapEnquiryRow) : [],
  };
}

export async function dbGetEnquiryById(
  id: string,
): Promise<{ configured: boolean; enquiry: EnquiryRecord | null }> {
  if (!(await isDatabaseConfigured())) {
    return { configured: false, enquiry: null };
  }
  const res = await executeParameterizedSql(
    `SELECT id, reference_code, name, email, phone, category, message,
            consent_accepted, status, created_at
     FROM private.ycs_enquiries
     WHERE id = $1
     LIMIT 1`,
    [id],
    { operation: "get_enquiry_by_id" },
  );
  return {
    configured: true,
    enquiry: res.ok && res.rows[0] ? mapEnquiryRow(res.rows[0]) : null,
  };
}

export async function dbListScopedApplications(
  scope: SearchSessionScope,
): Promise<{ configured: boolean; applications: JobApplicationRecord[] }> {
  if (!(await isDatabaseConfigured())) {
    return { configured: false, applications: [] };
  }

  if (scope.role === "staff" || scope.role === "admin") {
    const res = await executeParameterizedSql(
      `SELECT id, reference_code, job_id, job_slug, job_title, organization_id, employer_display,
              candidate_name, candidate_email, candidate_user_id, candidate_phone,
              current_location, experience_years, notice_period, cv_summary,
              consent_accepted, stage, submitted_at
       FROM private.ycs_applications
       ORDER BY submitted_at DESC`,
      [],
      { operation: "list_all_applications" },
    );
    return {
      configured: true,
      applications: res.ok ? res.rows.map(mapApplicationRow) : [],
    };
  }

  if (scope.role === "candidate") {
    const res = await executeParameterizedSql(
      `SELECT id, reference_code, job_id, job_slug, job_title, organization_id, employer_display,
              candidate_name, candidate_email, candidate_user_id, candidate_phone,
              current_location, experience_years, notice_period, cv_summary,
              consent_accepted, stage, submitted_at
       FROM private.ycs_applications
       WHERE candidate_user_id = $1
          OR (candidate_user_id IS NULL AND LOWER(candidate_email) = LOWER($2))
       ORDER BY submitted_at DESC`,
      [scope.userId ?? "", scope.email],
      { operation: "list_candidate_applications" },
    );
    return {
      configured: true,
      applications: res.ok ? res.rows.map(mapApplicationRow) : [],
    };
  }

  if (scope.role === "employer") {
    const orgIds = await dbResolveActiveEmployerOrgIds(scope);
    if (orgIds.length === 0) {
      return { configured: true, applications: [] };
    }
    const res = await executeParameterizedSql(
      `SELECT id, reference_code, job_id, job_slug, job_title, organization_id, employer_display,
              candidate_name, candidate_email, candidate_user_id, candidate_phone,
              current_location, experience_years, notice_period, cv_summary,
              consent_accepted, stage, submitted_at
       FROM private.ycs_applications
       WHERE stage IN ('Shortlisted', 'Interview Scheduled')
         AND organization_id = ANY($1::text[])
       ORDER BY submitted_at DESC`,
      [orgIds],
      { operation: "list_employer_applications" },
    );
    return {
      configured: true,
      applications: res.ok ? res.rows.map(mapApplicationRow) : [],
    };
  }

  return { configured: true, applications: [] };
}

export async function dbGetApplicationById(
  id: string,
): Promise<{ configured: boolean; application: JobApplicationRecord | null }> {
  if (!(await isDatabaseConfigured())) {
    return { configured: false, application: null };
  }
  const res = await executeParameterizedSql(
    `SELECT id, reference_code, job_id, job_slug, job_title, organization_id, employer_display,
            candidate_name, candidate_email, candidate_user_id, candidate_phone,
            current_location, experience_years, notice_period, cv_summary,
            consent_accepted, stage, submitted_at
     FROM private.ycs_applications
     WHERE id = $1
     LIMIT 1`,
    [id],
    { operation: "get_application_by_id" },
  );
  return {
    configured: true,
    application: res.ok && res.rows[0] ? mapApplicationRow(res.rows[0]) : null,
  };
}

export async function dbFindDuplicateApplication(
  jobId: string,
  candidateEmail: string,
): Promise<{ configured: boolean; duplicate: JobApplicationRecord | null }> {
  if (!(await isDatabaseConfigured())) {
    return { configured: false, duplicate: null };
  }
  const res = await executeParameterizedSql(
    `SELECT id, reference_code, job_id, job_slug, job_title, organization_id, employer_display,
            candidate_name, candidate_email, candidate_user_id, candidate_phone,
            current_location, experience_years, notice_period, cv_summary,
            consent_accepted, stage, submitted_at
     FROM private.ycs_applications
     WHERE job_id = $1
       AND LOWER(candidate_email) = LOWER($2)
       AND stage <> 'Withdrawn'
     LIMIT 1`,
    [jobId, candidateEmail.trim()],
    { operation: "find_duplicate_application" },
  );
  return {
    configured: true,
    duplicate: res.ok && res.rows[0] ? mapApplicationRow(res.rows[0]) : null,
  };
}

export async function dbListScopedRequirements(
  scope: SearchSessionScope,
): Promise<{ configured: boolean; requirements: EmployerRequirementRecord[] }> {
  if (!(await isDatabaseConfigured())) {
    return { configured: false, requirements: [] };
  }

  if (scope.role === "staff" || scope.role === "admin") {
    const res = await executeParameterizedSql(
      `SELECT id, reference_code, organization_id, organization_name, contact_name, contact_email,
              contact_phone, role_title, service_model, work_mode, headcount,
              location_city, budget_summary, notes, consent_accepted, status, submitted_at
       FROM private.ycs_employer_requirements
       ORDER BY submitted_at DESC`,
      [],
      { operation: "list_all_requirements" },
    );
    return {
      configured: true,
      requirements: res.ok ? res.rows.map(mapRequirementRow) : [],
    };
  }

  if (scope.role === "employer") {
    if (scope.accountStatus === "active") {
      const orgIds = await dbResolveActiveEmployerOrgIds(scope);
      if (orgIds.length === 0) {
        return { configured: true, requirements: [] };
      }
      const res = await executeParameterizedSql(
        `SELECT id, reference_code, organization_id, organization_name, contact_name, contact_email,
                contact_phone, role_title, service_model, work_mode, headcount,
                location_city, budget_summary, notes, consent_accepted, status, submitted_at
         FROM private.ycs_employer_requirements
         WHERE organization_id = ANY($1::text[])
         ORDER BY submitted_at DESC`,
        [orgIds],
        { operation: "list_employer_requirements" },
      );
      return {
        configured: true,
        requirements: res.ok ? res.rows.map(mapRequirementRow) : [],
      };
    }

    if (!scope.organizationId) {
      return { configured: true, requirements: [] };
    }
    const res = await executeParameterizedSql(
      `SELECT id, reference_code, organization_id, organization_name, contact_name, contact_email,
              contact_phone, role_title, service_model, work_mode, headcount,
              location_city, budget_summary, notes, consent_accepted, status, submitted_at
       FROM private.ycs_employer_requirements
       WHERE organization_id = $1 AND LOWER(contact_email) = LOWER($2)
       ORDER BY submitted_at DESC`,
      [scope.organizationId, scope.email],
      { operation: "list_pending_employer_requirements" },
    );
    return {
      configured: true,
      requirements: res.ok ? res.rows.map(mapRequirementRow) : [],
    };
  }

  return { configured: true, requirements: [] };
}

export async function dbGetRequirementById(
  id: string,
): Promise<{ configured: boolean; requirement: EmployerRequirementRecord | null }> {
  if (!(await isDatabaseConfigured())) {
    return { configured: false, requirement: null };
  }
  const res = await executeParameterizedSql(
    `SELECT id, reference_code, organization_id, organization_name, contact_name, contact_email,
            contact_phone, role_title, service_model, work_mode, headcount,
            location_city, budget_summary, notes, consent_accepted, status, submitted_at
     FROM private.ycs_employer_requirements
     WHERE id = $1
     LIMIT 1`,
    [id],
    { operation: "get_requirement_by_id" },
  );
  return {
    configured: true,
    requirement: res.ok && res.rows[0] ? mapRequirementRow(res.rows[0]) : null,
  };
}

export async function dbListScopedInterviews(
  scope: SearchSessionScope,
): Promise<{ configured: boolean; interviews: InterviewRecord[] }> {
  if (!(await isDatabaseConfigured())) {
    return { configured: false, interviews: [] };
  }

  if (scope.role === "staff" || scope.role === "admin") {
    const res = await executeParameterizedSql(
      `SELECT id, reference_code, application_id, candidate_name, job_title,
              organization_id, employer_display, scheduled_at, mode, location_or_link,
              interviewer, status, outcome_notes
       FROM private.ycs_interviews
       ORDER BY created_at DESC`,
      [],
      { operation: "list_all_interviews" },
    );
    return {
      configured: true,
      interviews: res.ok ? res.rows.map(mapInterviewRow) : [],
    };
  }

  if (scope.role === "candidate") {
    const res = await executeParameterizedSql(
      `SELECT i.id, i.reference_code, i.application_id, i.candidate_name, i.job_title,
              i.organization_id, i.employer_display, i.scheduled_at, i.mode, i.location_or_link,
              i.interviewer, i.status, i.outcome_notes
       FROM private.ycs_interviews i
       JOIN private.ycs_applications a ON a.id = i.application_id
       WHERE a.candidate_user_id = $1
          OR (a.candidate_user_id IS NULL AND LOWER(a.candidate_email) = LOWER($2))
       ORDER BY i.created_at DESC`,
      [scope.userId ?? "", scope.email],
      { operation: "list_candidate_interviews" },
    );
    return {
      configured: true,
      interviews: res.ok ? res.rows.map(mapInterviewRow) : [],
    };
  }

  if (scope.role === "employer") {
    const orgIds = await dbResolveActiveEmployerOrgIds(scope);
    if (orgIds.length === 0) {
      return { configured: true, interviews: [] };
    }
    const res = await executeParameterizedSql(
      `SELECT id, reference_code, application_id, candidate_name, job_title,
              organization_id, employer_display, scheduled_at, mode, location_or_link,
              interviewer, status, outcome_notes
       FROM private.ycs_interviews
       WHERE organization_id = ANY($1::text[])
       ORDER BY created_at DESC`,
      [orgIds],
      { operation: "list_employer_interviews" },
    );
    return {
      configured: true,
      interviews: res.ok ? res.rows.map(mapInterviewRow) : [],
    };
  }

  return { configured: true, interviews: [] };
}

export async function dbGetInterviewById(
  id: string,
): Promise<{ configured: boolean; interview: InterviewRecord | null }> {
  if (!(await isDatabaseConfigured())) {
    return { configured: false, interview: null };
  }
  const res = await executeParameterizedSql(
    `SELECT id, reference_code, application_id, candidate_name, job_title,
            organization_id, employer_display, scheduled_at, mode, location_or_link,
            interviewer, status, outcome_notes
     FROM private.ycs_interviews
     WHERE id = $1
     LIMIT 1`,
    [id],
    { operation: "get_interview_by_id" },
  );
  return {
    configured: true,
    interview: res.ok && res.rows[0] ? mapInterviewRow(res.rows[0]) : null,
  };
}

