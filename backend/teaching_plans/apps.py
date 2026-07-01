# backend/teaching_plans/apps.py
from django.apps import AppConfig


class TeachingPlansConfig(AppConfig):
    default_auto_field = "django.db.models.BigAutoField"
    name = "teaching_plans"
