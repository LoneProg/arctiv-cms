// ============================================================
// Arctiv — Zod validation schemas
// ============================================================
import { z } from "zod";

// ── Auth ─────────────────────────────────────────────────────
export const RegisterSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .regex(/[A-Z]/, "Password must contain at least one uppercase letter")
    .regex(/[0-9]/, "Password must contain at least one number"),
  role: z.enum(["client", "manager", "agency"], {
    errorMap: () => ({ message: "Role must be client, manager, or agency" }),
  }),
  full_name: z.string().min(1, "Full name is required").max(100),
});

export const LoginSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(1, "Password is required"),
});

// ── Profile ──────────────────────────────────────────────────
export const UpdateProfileSchema = z.object({
  full_name: z.string().min(1).max(100).optional(),
  bio: z.string().max(1000).optional(),
  location: z.string().max(100).optional(),
  website_url: z.string().url("Invalid URL").optional().or(z.literal("")),
  specialties: z.array(z.string()).max(10).optional(),
  availability: z.enum(["open", "busy", "unavailable"]).optional(),
  agency_name: z.string().max(100).optional(),
  team_size: z.number().int().min(1).max(10000).optional(),
});

// ── Social Accounts ──────────────────────────────────────────
export const CreateSocialAccountSchema = z.object({
  platform: z.enum(["instagram", "facebook", "twitter", "linkedin", "tiktok"]),
  account_name: z.string().min(1, "Account name is required").max(100),
  platform_account_id: z.string().optional(),
  avatar_url: z.string().url().optional().or(z.literal("")),
});

// ── Access Grants ────────────────────────────────────────────
export const GrantAccessSchema = z.object({
  social_account_id: z.string().uuid("Invalid social account ID"),
  granted_to_id: z.string().uuid("Invalid user ID"),
});

export const RevokeAccessSchema = z.object({
  grant_id: z.string().uuid("Invalid grant ID"),
});

// ── Relationships ────────────────────────────────────────────
export const HireManagerSchema = z.object({
  manager_id: z.string().uuid("Invalid manager ID"),
});

export const DismissManagerSchema = z.object({
  relationship_id: z.string().uuid("Invalid relationship ID"),
});

// ── Content Drafts ───────────────────────────────────────────
export const CreateDraftSchema = z.object({
  client_id: z.string().uuid("Invalid client ID"),
  social_account_id: z.string().uuid().optional(),
  caption: z.string().max(5000).optional(),
  media_urls: z.array(z.string().url()).max(10).optional(),
  scheduled_at: z.string().datetime({ offset: true }).optional(),
});

export const UpdateDraftSchema = CreateDraftSchema.partial().extend({
  status: z.enum(["draft", "pending_approval"]).optional(),
});

export const ReviewDraftSchema = z.object({
  action: z.enum(["approved", "rejected"]),
  rejection_note: z.string().max(500).optional(),
});

// ── Hub Posts ────────────────────────────────────────────────
export const CreateHubPostSchema = z.object({
  content: z.string().min(1, "Post content is required").max(3000),
  media_urls: z.array(z.string().url()).max(4).optional(),
});

export const CreateCommentSchema = z.object({
  content: z.string().min(1, "Comment is required").max(1000),
});

// ── Messages ─────────────────────────────────────────────────
export const CreateConversationSchema = z.object({
  participant_ids: z
    .array(z.string().uuid())
    .min(1, "At least one participant required")
    .max(49),
});

export const SendMessageSchema = z.object({
  conversation_id: z.string().uuid("Invalid conversation ID"),
  content: z.string().min(1, "Message cannot be empty").max(5000),
});

// ── Notifications ─────────────────────────────────────────────
export const MarkReadSchema = z.object({
  notification_ids: z.array(z.string().uuid()).min(1).optional(),
  all: z.boolean().optional(),
});
