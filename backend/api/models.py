from django.db import models


class Product(models.Model):
    CATEGORY_CHOICES = [
        ("washers", "Pralki"),
        ("fridges", "Lodówki"),
        ("promo", "Promocje"),
    ]

    name = models.CharField(max_length=255)
    brand = models.CharField(max_length=120, blank=True, default="")
    model = models.CharField(max_length=120, blank=True, default="")
    category = models.CharField(max_length=20, choices=CATEGORY_CHOICES)
    price = models.DecimalField(max_digits=10, decimal_places=2)
    image_url = models.URLField(blank=True, null=True)
    description = models.TextField(blank=True, default="")
    is_active = models.BooleanField(default=True)

    # Prosta flaga promocyjna (opcjonalnie)
    is_promo = models.BooleanField(default=False)

    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self) -> str:
        return self.name


class ProductFeature(models.Model):
    product = models.ForeignKey(Product, related_name="features", on_delete=models.CASCADE)
    key = models.CharField(max_length=80)     # np. capacity
    value = models.CharField(max_length=120)  # np. 8
    unit = models.CharField(max_length=30, blank=True, default="")  # np. kg

    def __str__(self) -> str:
        return f"{self.product_id}: {self.key}={self.value}{self.unit}"
