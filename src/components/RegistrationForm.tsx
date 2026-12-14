import React, { useState } from 'react';
import { ClubData, MemberData, MemberRole } from '../models/ClubModels';
import {
  RegistrationFormInput,
  VALID_ROLES,
  ValidationErrors,
  validateRegistrationForm,
} from '../utils/validation';

interface RegistrationFormProps {
  clubs: ClubData[];
  members: MemberData[];
  defaultClubId?: string;
  onRegisterMember: (payload: {
    rollNo: string;
    fullName: string;
    email: string;
    department: string;
    year: number;
    clubId: string;
    role: MemberRole;
  }) => Promise<void>;
  onNavigateDirectory: () => void;
}

const DEPARTMENTS = [
  'Computer Science',
  'Electronics & Comm.',
  'Mechanical Engineering',
  'Architecture & Design',
  'Engineering Physics',
  'Humanities',
];

export const RegistrationForm: React.FC<RegistrationFormProps> = ({
  clubs,
  members,
  defaultClubId = '',
  onRegisterMember,
  onNavigateDirectory,
}) => {
  const [form, setForm] = useState<RegistrationFormInput>({
    rollNo: '',
    fullName: '',
    email: '',
    department: 'Computer Science',
    year: '2',
    clubId: defaultClubId || (clubs[0]?.id ?? ''),
    role: MemberRole.Member,
  });

  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitBanner, setSubmitBanner] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const runValidation = (nextForm: RegistrationFormInput) => {
    const result = validateRegistrationForm(nextForm, clubs, members);
    setErrors(result.errors);
    return result;
  };

  const handleFieldChange = (field: keyof RegistrationFormInput, value: string) => {
    const updated = { ...form, [field]: value };
    setForm(updated);
    setTouched((prev) => ({ ...prev, [field]: true }));
    runValidation(updated);
    if (submitBanner) setSubmitBanner(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setTouched({
      rollNo: true,
      fullName: true,
      email: true,
      department: true,
      year: true,
      clubId: true,
      role: true,
    });

    const validation = runValidation(form);
    if (!validation.isValid) {
      setSubmitBanner({
        type: 'error',
        message: 'Resolve the highlighted validation issues before submitting.',
      });
      return;
    }

    setSubmitting(true);
    setSubmitBanner(null);
    try {
      await onRegisterMember({
        rollNo: form.rollNo.trim().toUpperCase(),
        fullName: form.fullName.trim(),
        email: form.email.trim().toLowerCase(),
        department: form.department,
        year: Number(form.year),
        clubId: form.clubId,
        role: form.role as MemberRole,
      });

      const targetClub = clubs.find((c) => c.id === form.clubId);
      setSubmitBanner({
        type: 'success',
        message: `Registered ${form.fullName.trim()} (${form.rollNo.trim().toUpperCase()}) into ${
          targetClub?.name ?? form.clubId
        } as ${form.role}.`,
      });
      setForm({
        rollNo: '',
        fullName: '',
        email: '',
        department: 'Computer Science',
        year: '2',
        clubId: form.clubId,
        role: MemberRole.Member,
      });
      setTouched({});
      setErrors({});
    } catch (err) {
      setSubmitBanner({
        type: 'error',
        message: err instanceof Error ? err.message : 'Unable to complete registration.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const fieldStateClass = (field: keyof ValidationErrors) => {
    if (!touched[field]) return '';
    return errors[field] ? 'is-invalid' : 'is-valid';
  };

  return (
    <section className="max-w-[960px] mx-auto px-6 py-10">
      <div className="mb-8">
        <p className="text-sm text-slate-500 mb-2">
          Student Enrollment · Bootstrap Grid · Real-Time Roll Validation
        </p>
        <h1 className="text-3xl font-bold tracking-tight text-slate-900 mb-2">
          Club Member Registration
        </h1>
        <p className="text-base text-slate-600 max-w-2xl">
          Enroll a student into an active campus club. Roll numbers, club availability, and
          leadership role quotas are validated client-side and persisted via the REST API.
        </p>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl p-6 md:p-8 shadow-sm">
        {submitBanner && (
          <div
            role="status"
            className={`mb-6 px-4 py-3 rounded-lg border text-sm flex flex-wrap items-center justify-between gap-3 ${
              submitBanner.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : 'bg-red-50 border-red-200 text-red-900'
            }`}
          >
            <span>{submitBanner.message}</span>
            {submitBanner.type === 'success' && (
              <button
                type="button"
                onClick={onNavigateDirectory}
                className="text-xs font-semibold underline text-emerald-900 bg-transparent border-0 p-0 cursor-pointer"
              >
                Inspect in Live Directory
              </button>
            )}
          </div>
        )}

        {/* EX1: Bootstrap 5 Responsive Form Grid */}
        <form onSubmit={handleSubmit} noValidate className="needs-validation">
          <div className="row g-3">
            <div className="col-md-4">
              <label htmlFor="reg-roll" className="form-label fw-semibold text-slate-800">
                Roll Number
              </label>
              <input
                id="reg-roll"
                type="text"
                placeholder="23CS104"
                value={form.rollNo}
                onChange={(e) => handleFieldChange('rollNo', e.target.value.toUpperCase())}
                className={`form-control font-mono-tabular ${fieldStateClass('rollNo')}`}
                required
              />
              {touched.rollNo && errors.rollNo ? (
                <div className="invalid-feedback d-block">{errors.rollNo}</div>
              ) : touched.rollNo ? (
                <div className="valid-feedback d-block">Valid institutional roll number.</div>
              ) : (
                <div className="form-text">Format: YYDEPT### (e.g. 23CS104)</div>
              )}
            </div>

            <div className="col-md-8">
              <label htmlFor="reg-name" className="form-label fw-semibold text-slate-800">
                Full Name
              </label>
              <input
                id="reg-name"
                type="text"
                placeholder="e.g. Diya Venkatesh"
                value={form.fullName}
                onChange={(e) => handleFieldChange('fullName', e.target.value)}
                className={`form-control ${fieldStateClass('fullName')}`}
                required
              />
              {touched.fullName && errors.fullName && (
                <div className="invalid-feedback d-block">{errors.fullName}</div>
              )}
            </div>

            <div className="col-md-6">
              <label htmlFor="reg-email" className="form-label fw-semibold text-slate-800">
                Campus Email
              </label>
              <input
                id="reg-email"
                type="email"
                placeholder="student@campus.edu"
                value={form.email}
                onChange={(e) => handleFieldChange('email', e.target.value)}
                className={`form-control ${fieldStateClass('email')}`}
                required
              />
              {touched.email && errors.email && (
                <div className="invalid-feedback d-block">{errors.email}</div>
              )}
            </div>

            <div className="col-md-4">
              <label htmlFor="reg-dept" className="form-label fw-semibold text-slate-800">
                Department
              </label>
              <select
                id="reg-dept"
                value={form.department}
                onChange={(e) => handleFieldChange('department', e.target.value)}
                className={`form-select ${fieldStateClass('department')}`}
                required
              >
                {DEPARTMENTS.map((dept) => (
                  <option key={dept} value={dept}>
                    {dept}
                  </option>
                ))}
              </select>
            </div>

            <div className="col-md-2">
              <label htmlFor="reg-year" className="form-label fw-semibold text-slate-800">
                Year
              </label>
              <select
                id="reg-year"
                value={form.year}
                onChange={(e) => handleFieldChange('year', e.target.value)}
                className={`form-select tabular-nums ${fieldStateClass('year')}`}
                required
              >
                <option value="1">1st</option>
                <option value="2">2nd</option>
                <option value="3">3rd</option>
                <option value="4">4th</option>
              </select>
            </div>

            <div className="col-md-6">
              <label htmlFor="reg-club" className="form-label fw-semibold text-slate-800">
                Target Student Club
              </label>
              <select
                id="reg-club"
                value={form.clubId}
                onChange={(e) => handleFieldChange('clubId', e.target.value)}
                className={`form-select ${fieldStateClass('clubId')}`}
                required
              >
                <option value="">Select a club...</option>
                {clubs.map((club) => (
                  <option key={club.id} value={club.id}>
                    {club.name} ({club.branchName})
                  </option>
                ))}
              </select>
              {touched.clubId && errors.clubId ? (
                <div className="invalid-feedback d-block">{errors.clubId}</div>
              ) : touched.clubId ? (
                <div className="valid-feedback d-block">Active club verified.</div>
              ) : null}
            </div>

            <div className="col-md-6">
              <label htmlFor="reg-role" className="form-label fw-semibold text-slate-800">
                Assigned Club Role
              </label>
              <select
                id="reg-role"
                value={form.role}
                onChange={(e) => handleFieldChange('role', e.target.value)}
                className={`form-select ${fieldStateClass('role')}`}
                required
              >
                {VALID_ROLES.map((role) => (
                  <option key={role} value={role}>
                    {role}
                  </option>
                ))}
              </select>
              {touched.role && errors.role ? (
                <div className="invalid-feedback d-block">{errors.role}</div>
              ) : touched.role ? (
                <div className="valid-feedback d-block">Role quota available.</div>
              ) : null}
            </div>

            <div className="col-12 pt-3 d-flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 mt-4">
              <span className="text-xs text-slate-500">
                Validated against TypeScript Member & Club constraints before persistence.
              </span>
              <div className="d-flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setForm({
                      rollNo: '',
                      fullName: '',
                      email: '',
                      department: 'Computer Science',
                      year: '2',
                      clubId: clubs[0]?.id ?? '',
                      role: MemberRole.Member,
                    });
                    setTouched({});
                    setErrors({});
                    setSubmitBanner(null);
                  }}
                  className="btn btn-outline-secondary px-4 py-2"
                >
                  Reset
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="btn btn-primary bg-blue-700 border-blue-700 hover:bg-blue-800 px-4 py-2"
                >
                  {submitting ? 'Submitting...' : 'Submit Registration'}
                </button>
              </div>
            </div>
          </div>
        </form>
      </div>
    </section>
  );
};
