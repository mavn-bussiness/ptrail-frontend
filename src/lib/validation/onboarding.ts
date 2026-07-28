import { z } from "zod";

// Mirrors the ->validate([...]) rules in OnboardingController::setup exactly.
// Keep in sync if the Laravel side changes.

export const orgIdentitySchema = z.object({
  organisation_name: z.string().min(1, "Required").max(255),
  short_name: z.string().max(20).optional().or(z.literal("")),
  tagline: z.string().max(255).optional().or(z.literal("")),
  timezone: z.string().min(1, "Required"),
  country: z.string().max(100).optional().or(z.literal("")),
  address: z.string().optional().or(z.literal("")),
  phone: z.string().max(50).optional().or(z.literal("")),
  email: z.string().email("Invalid email").optional().or(z.literal("")),
  website: z.string().url("Invalid URL").optional().or(z.literal("")),
  primary_colour: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/, "Must be a hex colour like #1a3a5c")
    .optional()
    .or(z.literal("")),
  document_ref_prefix: z
    .string()
    .max(10)
    .regex(/^[A-Za-z]*$/, "Letters only")
    .optional()
    .or(z.literal("")),
  max_attachment_size_mb: z.coerce.number().int().min(1).max(500).optional(),
});

export const adminAccountSchema = z
  .object({
    admin_name: z.string().min(1, "Required").max(255),
    admin_email: z.string().email("Invalid email"),
    admin_password: z.string().min(8, "At least 8 characters"),
    admin_password_confirmation: z.string().min(8, "At least 8 characters"),
  })
  .refine((data) => data.admin_password === data.admin_password_confirmation, {
    message: "Passwords don't match",
    path: ["admin_password_confirmation"],
  });

export const starterTemplateSchema = z.object({
  starter_template: z
    .enum(["hospital", "government", "corporate", "ngo", "education", "legal", ""])
    .optional(),
});

export const setupFormSchema = orgIdentitySchema
  .and(adminAccountSchema)
  .and(starterTemplateSchema);

export type SetupFormValues = z.infer<typeof setupFormSchema>;
