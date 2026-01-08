from django.contrib.auth.models import User
from rest_framework import serializers
from .models import Product, ProductFeature


class ProductFeatureSerializer(serializers.ModelSerializer):
    class Meta:
        model = ProductFeature
        fields = ["key", "value", "unit"]


class ProductSerializer(serializers.ModelSerializer):
    # Do porównywania w przyszłości — na liście możesz to wyłączyć, ale teraz zostawmy.
    features = ProductFeatureSerializer(many=True, read_only=True)

    class Meta:
        model = Product
        fields = ["id", "name", "brand", "model", "category", "price", "image_url", "description", "is_promo", "features"]


class RegisterSerializer(serializers.Serializer):
    first_name = serializers.CharField(required=False, allow_blank=True)
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True, min_length=6)

    def validate_email(self, value: str) -> str:
        # Trzymamy email jako username, żeby było prościej.
        if User.objects.filter(username=value).exists():
            raise serializers.ValidationError("Użytkownik o takim e-mailu już istnieje.")
        return value

    def create(self, validated_data):
        email = validated_data["email"]
        password = validated_data["password"]
        first_name = validated_data.get("first_name", "")

        user = User(username=email, email=email, first_name=first_name)
        user.set_password(password)
        user.save()
        return user


class UserMeSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ["id", "username", "email", "first_name"]
