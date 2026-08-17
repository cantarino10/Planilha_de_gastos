"""
URL configuration for Planilha project.

The `urlpatterns` list routes URLs to views. For more information please see:
    https://docs.djangoproject.com/en/6.1/topics/http/urls/
Examples:
Function views
    1. Add an import:  from my_app import views
    2. Add a URL to urlpatterns:  path('', views.home, name='home')
Class-based views
    1. Add an import:  from other_app.views import Home
    2. Add a URL to urlpatterns:  path('', Home.as_view(), name='home')
Including another URLconf
    1. Import the include() function: from django.urls import include, path
    2. Add a URL to urlpatterns:  path('blog/', include('blog.urls'))
"""
from django.contrib import admin
from django.urls import path, include
from django.views.generic import RedirectView
from . import views

urlpatterns = [
    path('', RedirectView.as_view(pattern_name='expenses', permanent=False)),
    path('expenses/', views.expenses, name='expenses'),
    path('reports/', views.reports, name='reports'),
    path('api/carregar-planilha/', views.carregar_planilha, name='carregar_planilha'),
    path('api/adicionar-gasto/', views.adicionar_gasto, name='adicionar_gasto'),
    path('api/deletar-gasto/', views.deletar_gasto, name='deletar_gasto'),
    path('api/adicionar-recorrentes/', views.adicionar_recorrentes, name='adicionar_recorrentes'),
    path('api/get-gastos/', views.get_gastos, name='get_gastos'),
    path('api/categorias/', views.get_categorias, name='get_categorias'),
    path('api/subcategorias/', views.get_subcategorias, name='get_subcategorias'),
    path('api/criar-subcategoria/', views.criar_subcategoria, name='criar_subcategoria'),
    path('api/relatorios/', views.get_relatorios, name='get_relatorios'),
]
