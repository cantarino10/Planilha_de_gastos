from django.db import models
from datetime import date


GASTADORES = (
    ("Vinicius", "Vinicius"),
    ("Thais", "Thais"),
    ("Gasto fixo", "Gasto fixo"),
)


class Categoria(models.Model):
    categoria = models.CharField(max_length=500)

    def __str__(self):
        return self.categoria

    class Meta:
        verbose_name_plural = "Categorias"
        ordering = ['categoria']


class Subcategoria(models.Model):
    planilha = models.ForeignKey('Planilha', on_delete=models.CASCADE, related_name='subcategorias_set')
    categoria = models.ForeignKey(Categoria, on_delete=models.CASCADE, related_name='subcategorias_set')
    subcategoria = models.CharField(max_length=500)

    def __str__(self):
        return self.subcategoria

    class Meta:
        verbose_name_plural = "Subcategorias"
        ordering = ['categoria__categoria', 'subcategoria']
        unique_together = ('planilha', 'categoria', 'subcategoria')


class Planilha(models.Model):
    mes = models.IntegerField()  # 1-12
    ano = models.IntegerField()
    criada_em = models.DateTimeField(auto_now_add=True)
    atualizada_em = models.DateTimeField(auto_now=True)

    class Meta:
        unique_together = ('mes', 'ano')
        ordering = ['-ano', '-mes']
        verbose_name_plural = "Planilhas"

    def __str__(self):
        meses = ['', 'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
                 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro']
        return f"{meses[self.mes]} de {self.ano}"

    @property
    def total_gastos(self):
        return sum(gasto.valor for gasto in self.gastos_set.all())


class Gastos(models.Model):
    planilha = models.ForeignKey(Planilha, on_delete=models.CASCADE, related_name='gastos_set')
    gasto = models.CharField(max_length=500)
    valor = models.DecimalField(max_digits=10, decimal_places=2)
    quemgastou = models.CharField(
        max_length=50,
        choices=GASTADORES
    )
    categoria = models.ForeignKey(Categoria, on_delete=models.SET_NULL, null=True, blank=True)
    subcategoria = models.ForeignKey(Subcategoria, on_delete=models.SET_NULL, null=True, blank=True, related_name='gastos_set')
    data = models.DateField()
    recorrente = models.BooleanField(default=False)
    criado_em = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-data', '-criado_em']
        verbose_name_plural = "Gastos"

    def __str__(self):
        return f"{self.gasto} - {self.valor:.2f} €"