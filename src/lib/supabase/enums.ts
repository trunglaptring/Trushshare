import type { Database } from "@/lib/supabase/types";

type Enums = Database["public"]["Enums"];

export type VerificationStatus = Enums["verification_status"];
export type EmploymentType = Enums["employment_type"];
export type PayUnit = Enums["pay_unit"];
export type JobStatus = Enums["job_status"];
export type ApplicationStatus = Enums["application_status"];
export type TransactionStatus = Enums["transaction_status"];
export type ParticipantRole = Enums["participant_role"];
export type DisputeCategory = Enums["dispute_category"];
export type DisputeStatus = Enums["dispute_status"];
