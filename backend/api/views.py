from django.contrib.auth.models import User
from django.db.models import Q
from rest_framework import generics, permissions
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Product
from .serializers import ProductSerializer, RegisterSerializer, UserMeSerializer


class ProductListView(generics.ListAPIView):

    serializer_class = ProductSerializer
    permission_classes = [permissions.AllowAny]

    def get_queryset(self):
        qs = Product.objects.filter(is_active=True).order_by("-created_at")

        q = (self.request.query_params.get("q") or "").strip()
        cat = (self.request.query_params.get("cat") or "").strip()

        if cat:
            if cat == "promo":
                qs = qs.filter(Q(category="promo") | Q(is_promo=True))
            else:
                qs = qs.filter(category=cat)

        if q:
            qs = qs.filter(
                Q(name__icontains=q) |
                Q(brand__icontains=q) |
                Q(model__icontains=q)
            )

        return qs


class RegisterView(generics.GenericAPIView):
    """
    POST /api/auth/register
    Body: { "first_name": "...", "email": "...", "password": "..." }
    """
    serializer_class = RegisterSerializer
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        return Response({"id": user.id, "email": user.email, "first_name": user.first_name})


class MeView(APIView):
    """
    GET /api/auth/me
    Wymaga JWT (Authorization: Bearer <token>)
    """
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        return Response(UserMeSerializer(request.user).data)

class ProductDetailView(generics.RetrieveAPIView):
    serializer_class = ProductSerializer

    def get_queryset(self):
        return Product.objects.filter(is_active=True)
