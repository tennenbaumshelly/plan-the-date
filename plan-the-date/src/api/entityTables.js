// AUTO-GENERATED from the original Base44 entity schemas (tools/gen_schema.py).
// Maps each entity name used in the code to its Supabase table and known columns.
export const ENTITY_TABLES = {
  "WeddingSettings": {
    "table": "wedding_settings",
    "columns": {
      "id": "uuid",
      "created_date": "timestamptz",
      "updated_date": "timestamptz",
      "created_by": "text",
      "owner_id": "uuid",
      "event_id": "text",
      "bride_name": "text",
      "groom_name": "text",
      "wedding_date": "date",
      "venue": "text",
      "location": "text",
      "estimated_guests": "double precision",
      "average_gift_amount": "double precision",
      "budget_target": "double precision",
      "couple_photo_url": "text",
      "invitation_image_url": "text",
      "google_sheet_id": "text",
      "team_emails": "jsonb"
    }
  },
  "Guests": {
    "table": "guests",
    "columns": {
      "id": "uuid",
      "created_date": "timestamptz",
      "updated_date": "timestamptz",
      "created_by": "text",
      "owner_id": "uuid",
      "wedding_id": "text",
      "event_id": "text",
      "top_group": "text",
      "sub_group_name": "text",
      "contact_name": "text",
      "other_guest_names": "text",
      "invite_name": "text",
      "phone": "text",
      "invite_type": "text",
      "gender": "text",
      "side": "text",
      "min_invited_count": "double precision",
      "max_invited_count": "double precision",
      "status": "text",
      "confirmed_count": "double precision",
      "notes": "text",
      "message_sent": "boolean",
      "last_message_sent_at": "timestamptz",
      "last_message_status": "text",
      "last_message_error": "text",
      "current_step": "text",
      "responded_at": "timestamptz"
    }
  },
  "Events": {
    "table": "events",
    "columns": {
      "id": "uuid",
      "created_date": "timestamptz",
      "updated_date": "timestamptz",
      "created_by": "text",
      "owner_id": "uuid",
      "event_name": "text",
      "event_date": "date",
      "event_location": "text",
      "host_names": "text",
      "invitation_image_url": "text",
      "twilio_template_sid": "text",
      "whatsapp_sender": "text"
    }
  },
  "EventMembers": {
    "table": "event_members",
    "columns": {
      "id": "uuid",
      "created_date": "timestamptz",
      "updated_date": "timestamptz",
      "created_by": "text",
      "owner_id": "uuid",
      "event_id": "text",
      "user_id": "text",
      "user_email": "text",
      "role": "text",
      "invited_by": "text",
      "created_at": "timestamptz"
    }
  },
  "BudgetItem": {
    "table": "budget_items",
    "columns": {
      "id": "uuid",
      "created_date": "timestamptz",
      "updated_date": "timestamptz",
      "created_by": "text",
      "owner_id": "uuid",
      "wedding_id": "text",
      "name": "text",
      "category": "text",
      "amount": "double precision",
      "deposit_paid": "double precision",
      "payment_status": "text",
      "notes": "text"
    }
  },
  "CalendarEvent": {
    "table": "calendar_events",
    "columns": {
      "id": "uuid",
      "created_date": "timestamptz",
      "updated_date": "timestamptz",
      "created_by": "text",
      "owner_id": "uuid",
      "wedding_id": "text",
      "title": "text",
      "date": "date",
      "start_time": "text",
      "end_time": "text",
      "location": "text",
      "notes": "text",
      "event_type": "text",
      "linked_vendor_id": "text",
      "linked_vendor_name": "text",
      "linked_task_id": "text",
      "linked_task_title": "text",
      "google_calendar_event_id": "text",
      "google_calendar_synced": "boolean",
      "sync_error": "text"
    }
  },
  "FeedbackReport": {
    "table": "feedback_reports",
    "columns": {
      "id": "uuid",
      "created_date": "timestamptz",
      "updated_date": "timestamptz",
      "created_by": "text",
      "owner_id": "uuid",
      "user_name": "text",
      "user_email": "text",
      "page": "text",
      "report_type": "text",
      "message": "text",
      "screenshot_url": "text",
      "status": "text"
    }
  },
  "GuestMessages": {
    "table": "guest_messages",
    "columns": {
      "id": "uuid",
      "created_date": "timestamptz",
      "updated_date": "timestamptz",
      "created_by": "text",
      "owner_id": "uuid",
      "guest_id": "text",
      "direction": "text",
      "message_text": "text",
      "message_type": "text",
      "sent_at": "timestamptz",
      "twilio_message_sid": "text",
      "delivery_status": "text"
    }
  },
  "MessageCampaigns": {
    "table": "message_campaigns",
    "columns": {
      "id": "uuid",
      "created_date": "timestamptz",
      "updated_date": "timestamptz",
      "created_by": "text",
      "owner_id": "uuid",
      "wedding_id": "text",
      "message_type": "text",
      "message_template": "text",
      "image_url": "text",
      "audience_segment": "text",
      "recipients_count": "double precision",
      "sent_count": "double precision",
      "failed_count": "double precision"
    }
  },
  "MessageDeliveries": {
    "table": "message_deliveries",
    "columns": {
      "id": "uuid",
      "created_date": "timestamptz",
      "updated_date": "timestamptz",
      "created_by": "text",
      "owner_id": "uuid",
      "campaign_id": "text",
      "guest_id": "text",
      "phone": "text",
      "final_message": "text",
      "status": "text",
      "sent_at": "timestamptz",
      "image_attached": "boolean"
    }
  },
  "MessageTemplate": {
    "table": "message_templates",
    "columns": {
      "id": "uuid",
      "created_date": "timestamptz",
      "updated_date": "timestamptz",
      "created_by": "text",
      "owner_id": "uuid",
      "wedding_id": "text",
      "message_type": "text",
      "template_text": "text"
    }
  },
  "RsvpDebugLog": {
    "table": "rsvp_debug_logs",
    "columns": {
      "id": "uuid",
      "created_date": "timestamptz",
      "updated_date": "timestamptz",
      "created_by": "text",
      "owner_id": "uuid",
      "flow_type": "text",
      "send_scope": "text",
      "guest_id": "text",
      "guest_name": "text",
      "phone": "text",
      "has_image": "boolean",
      "image_url": "text",
      "selected_mode": "text",
      "template_type": "text",
      "content_sid": "text",
      "twilio_message_sid": "text",
      "status": "text",
      "step": "text",
      "message": "text",
      "error_details": "text"
    }
  },
  "SeatingPlan": {
    "table": "seating_plans",
    "columns": {
      "id": "uuid",
      "created_date": "timestamptz",
      "updated_date": "timestamptz",
      "created_by": "text",
      "owner_id": "uuid",
      "wedding_id": "text",
      "name": "text",
      "scenario": "text",
      "notes": "text"
    }
  },
  "SeatingTable": {
    "table": "seating_tables",
    "columns": {
      "id": "uuid",
      "created_date": "timestamptz",
      "updated_date": "timestamptz",
      "created_by": "text",
      "owner_id": "uuid",
      "wedding_id": "text",
      "plan_id": "text",
      "name": "text",
      "shape": "text",
      "seat_count": "double precision",
      "seats": "jsonb"
    }
  },
  "Task": {
    "table": "tasks",
    "columns": {
      "id": "uuid",
      "created_date": "timestamptz",
      "updated_date": "timestamptz",
      "created_by": "text",
      "owner_id": "uuid",
      "wedding_id": "text",
      "title": "text",
      "description": "text",
      "assigned_to": "text",
      "assigned_role": "text",
      "due_date": "date",
      "status": "text",
      "notes": "text",
      "subtasks": "jsonb"
    }
  },
  "UserActivity": {
    "table": "user_activity",
    "columns": {
      "id": "uuid",
      "created_date": "timestamptz",
      "updated_date": "timestamptz",
      "created_by": "text",
      "owner_id": "uuid",
      "user_email": "text",
      "user_name": "text",
      "event_type": "text",
      "page": "text",
      "metadata": "text"
    }
  },
  "Vendor": {
    "table": "vendors",
    "columns": {
      "id": "uuid",
      "created_date": "timestamptz",
      "updated_date": "timestamptz",
      "created_by": "text",
      "owner_id": "uuid",
      "wedding_id": "text",
      "name": "text",
      "category": "text",
      "custom_category": "text",
      "price": "double precision",
      "price_type": "text",
      "description": "text",
      "included": "text",
      "notes": "text",
      "priority": "double precision",
      "include_in_budget": "boolean",
      "file_urls": "jsonb",
      "payment_status": "text",
      "contract_signed": "boolean",
      "deposit_required": "boolean",
      "deposit_amount": "double precision",
      "deposit_paid": "boolean",
      "deposit_paid_date": "date",
      "final_payment_paid": "boolean",
      "final_payment_paid_date": "date",
      "contact_name": "text",
      "contact_phone": "text",
      "status": "text"
    }
  },
  "VendorCategory": {
    "table": "vendor_categories",
    "columns": {
      "id": "uuid",
      "created_date": "timestamptz",
      "updated_date": "timestamptz",
      "created_by": "text",
      "owner_id": "uuid",
      "wedding_id": "text",
      "label": "text",
      "icon": "text",
      "gradient": "text"
    }
  }
};
