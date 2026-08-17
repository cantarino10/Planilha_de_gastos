from django.shortcuts import render, redirect
from django.http import JsonResponse
from django.views.decorators.http import require_http_methods
from django.views.decorators.csrf import csrf_exempt
import json
from datetime import datetime, timedelta
from .models import Planilha, Gastos, Categoria, Subcategoria

@require_http_methods(["GET", "POST"])
def expenses(request):
    """Exibe a página principal de despesas."""
    return render(request, "Main/expenses.html", {
        'initial_tab': 'inicio',
    })


@require_http_methods(["GET", "POST"])
def reports(request):
    """Exibe a página de relatórios."""
    return render(request, "Main/reports.html", {
        'initial_tab': 'relatorios',
    })

@require_http_methods(["POST"])
@csrf_exempt
def carregar_planilha(request):
    """Carrega uma planilha existente ou cria uma nova conforme a ação solicitada."""
    try:
        data = json.loads(request.body)
        mes = int(data.get('mes'))
        ano = int(data.get('ano'))
        acao = data.get('action', 'load')

        planilha = Planilha.objects.filter(mes=mes, ano=ano).first()

        if acao == 'create':
            if planilha is None:
                planilha = Planilha.objects.create(mes=mes, ano=ano)

            mes_anterior = mes - 1
            ano_anterior = ano
            if mes == 1:
                mes_anterior = 12
                ano_anterior = ano - 1

            recorrentes = []
            try:
                planilha_anterior = Planilha.objects.get(mes=mes_anterior, ano=ano_anterior)
                recorrentes_obj = planilha_anterior.gastos_set.filter(recorrente=True)
                recorrentes = list(recorrentes_obj.values(
                    'id', 'gasto', 'valor', 'categoria__categoria', 'subcategoria__subcategoria', 'quemgastou', 'recorrente'
                ))
            except Planilha.DoesNotExist:
                recorrentes = []

            return JsonResponse({
                'success': True,
                'existe': True,
                'planilha_criada': True,
                'planilha_id': planilha.id,
                'recorrentes': recorrentes,
                'gastos': [],
                'total': 0,
                'message': 'Planilha criada com sucesso.'
            })

        if planilha is None:
            return JsonResponse({
                'success': True,
                'existe': False,
                'planilha_criada': False,
                'planilha_id': None,
                'recorrentes': [],
                'gastos': [],
                'total': 0,
                'message': 'Você ainda não possui uma planilha criada para este período.'
            })

        gastos = planilha.gastos_set.all().values(
            'id', 'gasto', 'valor', 'categoria__categoria', 'subcategoria__subcategoria', 'quemgastou', 'data', 'recorrente'
        )

        return JsonResponse({
            'success': True,
            'existe': True,
            'planilha_criada': False,
            'planilha_id': planilha.id,
            'recorrentes': [],
            'gastos': list(gastos),
            'total': sum(float(g['valor']) for g in gastos) if gastos else 0,
            'message': 'Planilha carregada com sucesso.'
        })

    except Exception as e:
        return JsonResponse({'success': False, 'error': str(e)}, status=400)

@require_http_methods(["POST"])
@csrf_exempt
def adicionar_gasto(request):
    """Adiciona um novo gasto à planilha"""
    try:
        data = json.loads(request.body)
        planilha = Planilha.objects.get(id=data.get('planilha_id'))
        
        categoria = None
        subcategoria = None

        categoria_nome = (data.get('categoria') or '').strip()
        subcategoria_nome = (data.get('subcategoria') or '').strip()

        if categoria_nome:
            categoria, _ = Categoria.objects.get_or_create(categoria=categoria_nome)

        if categoria and subcategoria_nome:
            subcategoria, _ = Subcategoria.objects.get_or_create(
                planilha=planilha,
                categoria=categoria,
                subcategoria=subcategoria_nome
            )
        
        gasto = Gastos.objects.create(
            planilha=planilha,
            gasto=data.get('gasto'),
            valor=float(data.get('valor')),
            categoria=categoria,
            subcategoria=subcategoria,
            quemgastou=data.get('quemgastou'),
            data=data.get('data'),
            recorrente=data.get('recorrente', False)
        )
        
        return JsonResponse({
            'success': True,
            'gasto': {
                'id': gasto.id,
                'gasto': gasto.gasto,
                'valor': str(gasto.valor),
                'categoria': categoria.categoria if categoria else '',
                'subcategoria': subcategoria.subcategoria if subcategoria else '',
                'quemgastou': gasto.quemgastou,
                'data': str(gasto.data),
                'recorrente': gasto.recorrente
            }
        })
    
    except Exception as e:
        return JsonResponse({'success': False, 'error': str(e)}, status=400)

@require_http_methods(["POST"])
@csrf_exempt
def deletar_gasto(request):
    """Deleta um gasto da planilha"""
    try:
        data = json.loads(request.body)
        gasto = Gastos.objects.get(id=data.get('gasto_id'))
        gasto.delete()
        
        return JsonResponse({'success': True})
    
    except Gastos.DoesNotExist:
        return JsonResponse({'success': False, 'error': 'Gasto não encontrado'}, status=404)
    except Exception as e:
        return JsonResponse({'success': False, 'error': str(e)}, status=400)

@require_http_methods(["POST"])
@csrf_exempt
def adicionar_recorrentes(request):
    """Adiciona gastos recorrentes do mês anterior"""
    try:
        data = json.loads(request.body)
        planilha = Planilha.objects.get(id=data.get('planilha_id'))
        recorrentes_ids = data.get('recorrentes_ids', [])
        
        # Obter gastos recorrentes que serão copiados
        gastos_originais = Gastos.objects.filter(id__in=recorrentes_ids)
        
        # Copiar para a nova planilha
        novos_gastos = []
        for gasto_original in gastos_originais:
            novo_gasto = Gastos.objects.create(
                planilha=planilha,
                gasto=gasto_original.gasto,
                valor=gasto_original.valor,
                categoria=gasto_original.categoria,
                subcategoria=gasto_original.subcategoria,
                quemgastou=gasto_original.quemgastou,
                data=gasto_original.data,
                recorrente=gasto_original.recorrente
            )
            novos_gastos.append({
                'id': novo_gasto.id,
                'gasto': novo_gasto.gasto,
                'valor': str(novo_gasto.valor),
                'categoria': novo_gasto.categoria.categoria if novo_gasto.categoria else '',
                'subcategoria': novo_gasto.subcategoria.subcategoria if novo_gasto.subcategoria else '',
                'quemgastou': novo_gasto.quemgastou,
                'data': str(novo_gasto.data)
            })
        
        return JsonResponse({
            'success': True,
            'gastos_adicionados': novos_gastos
        })
    
    except Exception as e:
        return JsonResponse({'success': False, 'error': str(e)}, status=400)

@require_http_methods(["GET"])
def get_gastos(request):
    """Retorna todos os gastos de uma planilha"""
    try:
        planilha_id = request.GET.get('planilha_id')
        planilha = Planilha.objects.get(id=planilha_id)
        
        gastos = planilha.gastos_set.all().values(
            'id', 'gasto', 'valor', 'categoria__categoria', 'subcategoria__subcategoria', 'quemgastou', 'data', 'recorrente'
        )
        
        return JsonResponse({
            'success': True,
            'gastos': list(gastos),
            'total': planilha.total_gastos
        })
    
    except Exception as e:
        return JsonResponse({'success': False, 'error': str(e)}, status=400)

@require_http_methods(["GET"])
@csrf_exempt
def get_categorias(request):
    """Retorna todas as categorias"""
    try:
        categorias = Categoria.objects.values_list('categoria', flat=True).order_by('categoria')
        return JsonResponse({
            'success': True,
            'categorias': list(categorias)
        })
    except Exception as e:
        return JsonResponse({'success': False, 'error': str(e)}, status=400)


@require_http_methods(["GET"])
@csrf_exempt
def get_subcategorias(request):
    """Retorna as subcategorias da categoria selecionada na planilha ativa."""
    try:
        categoria_nome = request.GET.get('categoria')
        planilha_id = request.GET.get('planilha_id')

        categoria = Categoria.objects.filter(categoria=categoria_nome).first()
        if not categoria:
            return JsonResponse({'success': True, 'subcategorias': []})

        planilha = None
        if planilha_id:
            planilha = Planilha.objects.filter(id=planilha_id).first()

        queryset = Subcategoria.objects.filter(categoria=categoria)
        if planilha:
            queryset = queryset.filter(planilha=planilha)

        subcategorias = list(queryset.values_list('subcategoria', flat=True).order_by('subcategoria'))
        return JsonResponse({'success': True, 'subcategorias': subcategorias})
    except Exception as e:
        return JsonResponse({'success': False, 'error': str(e)}, status=400)


@require_http_methods(["POST"])
@csrf_exempt
def criar_subcategoria(request):
    """Cria uma nova subcategoria vinculada à planilha e categoria."""
    try:
        data = json.loads(request.body)
        categoria_nome = data.get('categoria')
        subcategoria_nome = data.get('subcategoria')
        planilha_id = data.get('planilha_id')

        if not categoria_nome or not subcategoria_nome or not planilha_id:
            return JsonResponse({'success': False, 'error': 'Categoria, subcategoria e planilha são obrigatórias.'}, status=400)

        categoria, _ = Categoria.objects.get_or_create(categoria=categoria_nome)
        planilha = Planilha.objects.get(id=planilha_id)
        subcategoria, created = Subcategoria.objects.get_or_create(
            planilha=planilha,
            categoria=categoria,
            subcategoria=subcategoria_nome,
        )

        return JsonResponse({'success': True, 'created': created, 'subcategoria': subcategoria.subcategoria})
    except Exception as e:
        return JsonResponse({'success': False, 'error': str(e)}, status=400)


@require_http_methods(["GET"])
@csrf_exempt
def get_relatorios(request):
    """Retorna dados agregados para os relatórios de um período específico."""
    try:
        mes = int(request.GET.get('mes', 0))
        ano = int(request.GET.get('ano', 0))

        if not mes or not ano:
            return JsonResponse({'success': False, 'error': 'Mês e ano são obrigatórios'}, status=400)

        planilha = Planilha.objects.filter(mes=mes, ano=ano).first()

        if not planilha:
            return JsonResponse({
                'success': True,
                'existe': False,
                'categorias': [],
                'subcategorias': [],
                'pessoas': [],
                'recorrentes': [],
                'total': 0,
                'gastos_por_mes': []
            })

        gastos = planilha.gastos_set.all()

        # Dados por categoria
        categorias_dict = {}
        for gasto in gastos:
            categoria_nome = gasto.categoria.categoria if gasto.categoria else 'Sem categoria'
            if categoria_nome not in categorias_dict:
                categorias_dict[categoria_nome] = 0
            categorias_dict[categoria_nome] += float(gasto.valor)

        # Dados por subcategoria
        subcategorias_dict = {}
        for gasto in gastos:
            subcategoria_nome = gasto.subcategoria.subcategoria if gasto.subcategoria else 'Sem subcategoria'
            if subcategoria_nome not in subcategorias_dict:
                subcategorias_dict[subcategoria_nome] = 0
            subcategorias_dict[subcategoria_nome] += float(gasto.valor)

        # Dados por pessoa
        pessoas_dict = {}
        for gasto in gastos:
            pessoa = gasto.quemgastou
            if pessoa not in pessoas_dict:
                pessoas_dict[pessoa] = 0
            pessoas_dict[pessoa] += float(gasto.valor)

        # Dados recorrentes vs não recorrentes
        recorrentes_valor = sum(float(g.valor) for g in gastos.filter(recorrente=True))
        nao_recorrentes_valor = sum(float(g.valor) for g in gastos.filter(recorrente=False))

        # Evolução mensal (12 meses, incluindo o mês selecionado no final)
        gastos_por_mes = {}
        for i in range(11, -1, -1):
            mes_calc = mes - i
            ano_calc = ano

            while mes_calc <= 0:
                mes_calc += 12
                ano_calc -= 1

            while mes_calc > 12:
                mes_calc -= 12
                ano_calc += 1

            planilha_mes = Planilha.objects.filter(mes=mes_calc, ano=ano_calc).first()
            if planilha_mes:
                total_mes = sum(float(g.valor) for g in planilha_mes.gastos_set.all())
            else:
                total_mes = 0

            data_str = f"{ano_calc}-{mes_calc:02d}"
            gastos_por_mes[data_str] = total_mes

        # Comparação do mês atual com o mês anterior por categoria
        mes_anterior = mes - 1 if mes > 1 else 12
        ano_anterior = ano if mes > 1 else ano - 1

        planilha_anterior = Planilha.objects.filter(mes=mes_anterior, ano=ano_anterior).first()
        categorias_atual = categorias_dict.copy()
        categorias_anterior = {}

        if planilha_anterior:
            for gasto in planilha_anterior.gastos_set.all():
                categoria_nome = gasto.categoria.categoria if gasto.categoria else 'Sem categoria'
                categorias_anterior[categoria_nome] = categorias_anterior.get(categoria_nome, 0) + float(gasto.valor)

        labels_comparacao = sorted(set(categorias_atual.keys()) | set(categorias_anterior.keys()))
        comparacao_categorias = {
            'labels': labels_comparacao,
            'atual': {label: categorias_atual.get(label, 0) for label in labels_comparacao},
            'anterior': {label: categorias_anterior.get(label, 0) for label in labels_comparacao}
        }

        total = sum(float(g.valor) for g in gastos)

        return JsonResponse({
            'success': True,
            'existe': True,
            'categorias': dict(sorted(categorias_dict.items())),
            'subcategorias': dict(sorted(subcategorias_dict.items())),
            'pessoas': dict(sorted(pessoas_dict.items())),
            'recorrentes': {
                'planejados': recorrentes_valor,
                'nao_planejados': nao_recorrentes_valor
            },
            'gastos_por_mes': gastos_por_mes,
            'comparacao_categorias': comparacao_categorias,
            'total': total
        })

    except Exception as e:
        return JsonResponse({'success': False, 'error': str(e)}, status=400)
