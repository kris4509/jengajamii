from django.contrib import admin

from .models import County, InfrastructureCategory, SubCounty, Ward


@admin.register(InfrastructureCategory)
class InfrastructureCategoryAdmin(admin.ModelAdmin):
    list_display = ('name', 'is_active', 'sort_order')
    list_filter = ('is_active',)
    search_fields = ('name',)


@admin.register(County)
class CountyAdmin(admin.ModelAdmin):
    list_display = ('code', 'name', 'is_active')
    list_filter = ('is_active',)
    search_fields = ('code', 'name')


@admin.register(SubCounty)
class SubCountyAdmin(admin.ModelAdmin):
    list_display = ('name', 'county')
    list_filter = ('county',)
    search_fields = ('name', 'county__name')


@admin.register(Ward)
class WardAdmin(admin.ModelAdmin):
    list_display = ('name', 'subcounty')
    list_filter = ('subcounty__county',)
    search_fields = ('name', 'subcounty__name', 'subcounty__county__name')
