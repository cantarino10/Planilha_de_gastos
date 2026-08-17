from django.contrib import admin
from .models import Categoria, Planilha, Gastos, Subcategoria

@admin.register(Categoria)
class CategoriaAdmin(admin.ModelAdmin):
    list_display = ['categoria']
    search_fields = ['categoria']
    ordering = ['categoria']

@admin.register(Subcategoria)
class SubcategoriaAdmin(admin.ModelAdmin):
    list_display = ['planilha', 'categoria', 'subcategoria']
    list_filter = ['planilha__mes', 'planilha__ano', 'categoria']
    search_fields = ['subcategoria']
    ordering = ['planilha__ano', 'planilha__mes', 'categoria__categoria', 'subcategoria']

@admin.register(Planilha)
class PlanilhaAdmin(admin.ModelAdmin):
    list_display = ['__str__', 'criada_em', 'total_gastos']
    list_filter = ['ano', 'mes']
    readonly_fields = ['criada_em', 'atualizada_em']
    fieldsets = (
        ('Informações', {
            'fields': ('mes', 'ano', 'total_gastos')
        }),
        ('Timestamps', {
            'fields': ('criada_em', 'atualizada_em'),
            'classes': ('collapse',)
        }),
    )

@admin.register(Gastos)
class GastosAdmin(admin.ModelAdmin):
    list_display = ['gasto', 'valor', 'categoria', 'subcategoria', 'quemgastou', 'data', 'recorrente', 'planilha']
    list_filter = ['data', 'quemgastou', 'recorrente', 'categoria', 'subcategoria', 'planilha__mes', 'planilha__ano']
    search_fields = ['gasto', 'quemgastou']
    readonly_fields = ['criado_em']
    fieldsets = (
        ('Informações do Gasto', {
            'fields': ('planilha', 'gasto', 'valor', 'categoria', 'subcategoria', 'quemgastou')
        }),
        ('Detalhes', {
            'fields': ('data', 'recorrente', 'criado_em'),
        }),
    )
    date_hierarchy = 'data'
    ordering = ['-data', '-criado_em']
