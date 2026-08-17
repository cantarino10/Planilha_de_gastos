#!/usr/bin/env python
import os
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'Planilha.settings')
django.setup()

from Main.models import Gastos, Planilha, Categoria, Subcategoria

print("=" * 60)
print("ESTADO DO BANCO DE DADOS")
print("=" * 60)

print("\nPlanilhas:")
for p in Planilha.objects.all():
    count = p.gastos_set.count()
    print(f"  {p.mes}/{p.ano}: {count} gastos")

print("\nGastos:")
for g in Gastos.objects.all():
    cat = g.categoria.categoria if g.categoria else 'N/A'
    subcat = g.subcategoria.subcategoria if g.subcategoria else 'N/A'
    rec = "Recorrente" if g.recorrente else ""
    print(f"  - {g.gasto}: {g.valor}€ | {cat}/{subcat} | {g.quemgastou} | {g.data} {rec}")

print("\nCategorias:")
for c in Categoria.objects.all():
    print(f"  - {c.categoria}")

print("\nSubcategorias:")
for s in Subcategoria.objects.all():
    print(f"  - {s.categoria.categoria}/{s.subcategoria}")

print("\n" + "=" * 60)
