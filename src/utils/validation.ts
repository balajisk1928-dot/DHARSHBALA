import { ClubData, MemberData, MemberRole } from '../models/ClubModels';

export interface RegistrationFormInput {
  rollNo: string;
  fullName: string;
  email: string;
  department: string;
  year: string;
  clubId: string;
  role: string;
}

export interface ValidationErrors {
  rollNo?: string;
  fullName?: string;
  email?: string;
  department?: string;
  year?: string;
  clubId?: string;
  role?: string;
}

export const ROLL_NO_PATTERN = /^[0-9]{2}[A-Z]{2,4}[0-9]{3}$/;
export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const VALID_ROLES = Object.values(MemberRole) as string[];

export function validateRegistrationForm(
  input: RegistrationFormInput,
  clubs: ClubData[],
  existingMembers: MemberData[]
): { isValid: boolean; errors: ValidationErrors } {
  const errors: ValidationErrors = {};

  const normalizedRoll = input.rollNo.trim().toUpperCase();
  if (!normalizedRoll) {
    errors.rollNo = 'Roll number is required (e.g. 23CS104).';
  } else if (!ROLL_NO_PATTERN.test(normalizedRoll)) {
    errors.rollNo = 'Use format: 2-digit year + 2–4 letter dept + 3-digit ID (e.g. 23CS104).';
  } else if (
    input.clubId &&
    existingMembers.some(
      (m) => m.rollNo.toUpperCase() === normalizedRoll && m.clubId === input.clubId
    )
  ) {
    errors.rollNo = `Roll ${normalizedRoll} is already registered in this club.`;
  }

  const trimmedName = input.fullName.trim();
  if (!trimmedName) {
    errors.fullName = 'Student full name is required.';
  } else if (trimmedName.length < 3) {
    errors.fullName = 'Enter at least 3 characters for full name.';
  }

  const trimmedEmail = input.email.trim();
  if (!trimmedEmail) {
    errors.email = 'Institutional email address is required.';
  } else if (!EMAIL_PATTERN.test(trimmedEmail)) {
    errors.email = 'Enter a valid email address (e.g. student@campus.edu).';
  }

  if (!input.department.trim()) {
    errors.department = 'Select an academic department.';
  }

  const parsedYear = Number(input.year);
  if (!input.year || Number.isNaN(parsedYear) || parsedYear < 1 || parsedYear > 4) {
    errors.year = 'Year of study must be between 1 and 4.';
  }

  if (!input.clubId) {
    errors.clubId = 'Select a target student club.';
  } else if (!clubs.some((c) => c.id === input.clubId)) {
    errors.clubId = 'Selected club is not recognized in the active registry.';
  }

  if (!input.role) {
    errors.role = 'Assign a club membership role.';
  } else if (!VALID_ROLES.includes(input.role)) {
    errors.role = 'Invalid role selected.';
  } else if (
    (input.role === MemberRole.Coordinator || input.role === MemberRole.TechLead) &&
    input.clubId &&
    existingMembers.filter((m) => m.clubId === input.clubId && m.role === input.role).length >= 2
  ) {
    errors.role = `This club already has 2 ${input.role}s assigned.`;
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}
