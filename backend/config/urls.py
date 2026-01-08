from django.contrib import admin
from django.urls import path, include
from django.http import JsonResponse

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/ping/", lambda request: JsonResponse({"ok": True})),
    path("api/", include("api.urls")),
]
