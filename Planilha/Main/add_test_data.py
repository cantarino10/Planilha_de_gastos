#!/usr/bin/env python
import os
import django
from datetime import datetime, timedelta

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'Planilha.settings')
django.setup()

from Main.models import Gastos, Planilha, Categoria, Subcategoria

# Limpar dados de teste anteriores
Gastos.objects.all().delete()
Planilha.objects.all().delete()
Categoria.objects.all().delete()
Subcategoria.objects.all().delete()

# Criar planilhas para 3 meses primeiro
meses = [
    (5, 2026),  # Maio
    (6, 2026),  # Junho
    (8, 2026),  # Agosto
]

planilhas = {}
for mes, ano in meses:
    planilha = Planilha.objects.create(mes=mes, ano=ano)
    planilhas[(mes, ano)] = planilha
    print(f"✅ Planilha criada: {mes}/{ano}")

# Criar categorias
cat_alimentacao = Categoria.objects.create(categoria='Alimentação')
cat_aluguel = Categoria.objects.create(categoria='Aluguel')
cat_carro = Categoria.objects.create(categoria='Carro')
cat_compras = Categoria.objects.create(categoria='Compras parceladas')

# Usar uma planilha como referência para as subcategorias
p_ref = planilhas[(5, 2026)]

# Criar subcategorias
sub_mercado = Subcategoria.objects.create(categoria=cat_alimentacao, subcategoria='Mercado', planilha=p_ref)
sub_restaurante = Subcategoria.objects.create(categoria=cat_alimentacao, subcategoria='Restaurante', planilha=p_ref)
sub_aluguel_mor = Subcategoria.objects.create(categoria=cat_aluguel, subcategoria='Moradia', planilha=p_ref)
sub_combustivel = Subcategoria.objects.create(categoria=cat_carro, subcategoria='Combustível', planilha=p_ref)
sub_prestacao = Subcategoria.objects.create(categoria=cat_carro, subcategoria='Prestação', planilha=p_ref)

print("✅ Categorias e subcategorias criadas")

# Adicionar gastos para maio
print("\n📊 Adicionando gastos para Maio...")
p_maio = planilhas[(5, 2026)]
Gastos.objects.create(
    planilha=p_maio, gasto='Mercado', valor=200,
    categoria=cat_alimentacao, subcategoria=sub_mercado,
    quemgastou='Vinicius', data='2026-05-05', recorrente=False
)
Gastos.objects.create(
    planilha=p_maio, gasto='Restaurante', valor=85,
    categoria=cat_alimentacao, subcategoria=sub_restaurante,
    quemgastou='Thais', data='2026-05-10', recorrente=False
)
Gastos.objects.create(
    planilha=p_maio, gasto='Aluguel', valor=1200,
    categoria=cat_aluguel, subcategoria=sub_aluguel_mor,
    quemgastou='Gasto fixo', data='2026-05-01', recorrente=True
)
Gastos.objects.create(
    planilha=p_maio, gasto='Combustível', valor=60,
    categoria=cat_carro, subcategoria=sub_combustivel,
    quemgastou='Vinicius', data='2026-05-15', recorrente=False
)
Gastos.objects.create(
    planilha=p_maio, gasto='Prestação Clio', valor=300,
    categoria=cat_carro, subcategoria=sub_prestacao,
    quemgastou='Gasto fixo', data='2026-05-01', recorrente=True
)

# Adicionar gastos para junho
print("📊 Adicionando gastos para Junho...")
p_junho = planilhas[(6, 2026)]
Gastos.objects.create(
    planilha=p_junho, gasto='Mercado', valor=220,
    categoria=cat_alimentacao, subcategoria=sub_mercado,
    quemgastou='Thais', data='2026-06-05', recorrente=False
)
Gastos.objects.create(
    planilha=p_junho, gasto='Restaurante', valor=120,
    categoria=cat_alimentacao, subcategoria=sub_restaurante,
    quemgastou='Vinicius', data='2026-06-12', recorrente=False
)
Gastos.objects.create(
    planilha=p_junho, gasto='Aluguel', valor=1200,
    categoria=cat_aluguel, subcategoria=sub_aluguel_mor,
    quemgastou='Gasto fixo', data='2026-06-01', recorrente=True
)
Gastos.objects.create(
    planilha=p_junho, gasto='Prestação Clio', valor=300,
    categoria=cat_carro, subcategoria=sub_prestacao,
    quemgastou='Gasto fixo', data='2026-06-01', recorrente=True
)

# Adicionar gastos para agosto (com o já existente)
print("📊 Adicionando gastos para Agosto...")
p_agosto = planilhas[(8, 2026)]
Gastos.objects.create(
    planilha=p_agosto, gasto='Mercado', valor=150.50,
    categoria=cat_alimentacao, subcategoria=sub_mercado,
    quemgastou='Vinicius', data='2026-08-17', recorrente=False
)
Gastos.objects.create(
    planilha=p_agosto, gasto='Restaurante', valor=95,
    categoria=cat_alimentacao, subcategoria=sub_restaurante,
    quemgastou='Thais', data='2026-08-20', recorrente=False
)
Gastos.objects.create(
    planilha=p_agosto, gasto='Aluguel', valor=1200,
    categoria=cat_aluguel, subcategoria=sub_aluguel_mor,
    quemgastou='Gasto fixo', data='2026-08-01', recorrente=True
)
Gastos.objects.create(
    planilha=p_agosto, gasto='Combustível', valor=70,
    categoria=cat_carro, subcategoria=sub_combustivel,
    quemgastou='Vinicius', data='2026-08-15', recorrente=False
)
Gastos.objects.create(
    planilha=p_agosto, gasto='Prestação Clio', valor=300,
    categoria=cat_carro, subcategoria=sub_prestacao,
    quemgastou='Gasto fixo', data='2026-08-01', recorrente=True
)

print("\n✅ Dados de teste adicionados com sucesso!")
print("\nResumo:")
print(f"  Total de planilhas: {Planilha.objects.count()}")
print(f"  Total de gastos: {Gastos.objects.count()}")
print(f"  Total de categorias: {Categoria.objects.count()}")
print(f"  Total de subcategorias: {Subcategoria.objects.count()}")
