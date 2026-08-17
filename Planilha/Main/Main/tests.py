from django.test import TestCase

from .models import Categoria, Planilha, Subcategoria


class SubcategoriaModelTests(TestCase):
    def test_subcategoria_pode_ser_criada_com_fk_para_planilha_e_categoria(self):
        planilha = Planilha.objects.create(mes=8, ano=2026)
        categoria = Categoria.objects.create(categoria='Alimentação')

        subcategoria = Subcategoria.objects.create(
            planilha=planilha,
            categoria=categoria,
            subcategoria='Mercado'
        )

        self.assertEqual(subcategoria.planilha, planilha)
        self.assertEqual(subcategoria.categoria, categoria)
        self.assertEqual(subcategoria.subcategoria, 'Mercado')
