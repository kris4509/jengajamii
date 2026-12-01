from django.shortcuts import get_object_or_404
from rest_framework import generics
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.permissions import AllowAny, IsAuthenticated

from .models import County, InfrastructureCategory, SubCounty, Ward
from .serializers import (
    CountySerializer,
    InfrastructureCategorySerializer,
    InfrastructureReportCreateSerializer,
    SubCountySerializer,
    WardSerializer,
)


class InfrastructureCategoryListView(generics.ListAPIView):
    permission_classes = (AllowAny,)
    serializer_class = InfrastructureCategorySerializer
    queryset = InfrastructureCategory.objects.filter(is_active=True)


class CountyListView(generics.ListAPIView):
    permission_classes = (AllowAny,)
    serializer_class = CountySerializer
    queryset = County.objects.filter(is_active=True)


class SubCountyListView(generics.ListAPIView):
    permission_classes = (AllowAny,)
    serializer_class = SubCountySerializer

    def get_queryset(self):
        county = get_object_or_404(
            County.objects.filter(is_active=True),
            pk=self.kwargs['county_id'],
        )
        return SubCounty.objects.filter(county=county)


class WardListView(generics.ListAPIView):
    permission_classes = (AllowAny,)
    serializer_class = WardSerializer

    def get_queryset(self):
        subcounty = get_object_or_404(
            SubCounty.objects.filter(county__is_active=True),
            pk=self.kwargs['subcounty_id'],
        )
        return Ward.objects.filter(subcounty=subcounty)


class InfrastructureReportCreateView(generics.CreateAPIView):
    permission_classes = (IsAuthenticated,)
    parser_classes = (MultiPartParser, FormParser, JSONParser)
    serializer_class = InfrastructureReportCreateSerializer

    def perform_create(self, serializer):
        serializer.save(reporter=self.request.user)
