CREATE TYPE "public"."shift_mood" AS ENUM('great', 'normal', 'exhausting');--> statement-breakpoint
CREATE TYPE "public"."shift_status" AS ENUM('upcoming', 'active', 'completed', 'missed', 'cancelled');--> statement-breakpoint
CREATE TYPE "public"."shift_type" AS ENUM('morning', 'evening', 'night', 'on_call', 'opd', 'ward_round', 'custom');--> statement-breakpoint
CREATE TYPE "public"."leave_status" AS ENUM('approved', 'pending');--> statement-breakpoint
CREATE TYPE "public"."leave_type" AS ENUM('vacation', 'sick', 'conference', 'training', 'personal');--> statement-breakpoint
CREATE TABLE "users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"role" text,
	"preferred_hospital" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "users_email_unique" UNIQUE("email")
);
--> statement-breakpoint
CREATE TABLE "shifts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid,
	"date" text NOT NULL,
	"date_label" text NOT NULL,
	"hospital" text NOT NULL,
	"department" text NOT NULL,
	"shift_type" "shift_type" NOT NULL,
	"shift_name" text,
	"scheduled_start" text NOT NULL,
	"scheduled_end" text NOT NULL,
	"actual_start" text,
	"actual_end" text,
	"break_minutes" integer,
	"mood" "shift_mood",
	"notes" text,
	"status" "shift_status" DEFAULT 'upcoming' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "leaves" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid,
	"start_date" text NOT NULL,
	"end_date" text NOT NULL,
	"leave_type" "leave_type" NOT NULL,
	"reason" text,
	"notes" text,
	"days_count" integer DEFAULT 1 NOT NULL,
	"status" "leave_status" DEFAULT 'pending' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "shifts" ADD CONSTRAINT "shifts_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "leaves" ADD CONSTRAINT "leaves_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;