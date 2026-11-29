import { Component, signal, computed, inject, OnInit, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { BaseChartDirective } from 'ng2-charts';
import { ChartConfiguration } from 'chart.js';
import { DecimalPipe, DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { AdminService } from '../../../../core/services/admin-service';

type EstadoPedido =
  | 'PENDIENTE'
  | 'CONFIRMADO'
  | 'EN_PREPARACION'
  | 'ENVIADO'
  | 'ENTREGADO'
  | 'CANCELADO';

interface DashboardStats {
  totalProductos: number | null;
  pedidosHoy: number | null;
  pedidosMes: number | null;
  totalPedidos: number | null;
  totalClientes: number | null;
  ventasHoy: number | null;
  ventasMes: number | null;
  ventasTotales: number | null;
  pedidosPendientes: number | null;
  productosStockBajo: number | null;
}

interface PedidoReciente {
  id: number;
  numeroPedido: string;
  cliente: string;
  fecha: string;
  total: number;
  estado: EstadoPedido;
}

interface ProductoStockBajo {
  id: number;
  nombre: string;
  stock: number;
}

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [RouterLink, DecimalPipe, DatePipe, BaseChartDirective],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.scss',
})
export class Dashboard implements OnInit {
  private readonly adminService = inject(AdminService);

  private readonly platformId = inject(PLATFORM_ID);
  esNavegador = isPlatformBrowser(this.platformId);

  barChartData: ChartConfiguration<'bar'>['data'] = {
    labels: ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'],
    datasets: [
      {
        label: 'Ingresos (S/)',
        data: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
      },
    ],
  };

  barChartOptions: ChartConfiguration<'bar'>['options'] = {
    responsive: true,
    maintainAspectRatio: false,
  };

  estadisticas = signal<DashboardStats>({
    totalProductos: null,
    pedidosHoy: null,
    pedidosMes: null,
    totalPedidos: null,
    totalClientes: null,
    ventasHoy: null,
    ventasMes: null,
    ventasTotales: null,
    pedidosPendientes: null,
    productosStockBajo: null
  });

  pedidosRecientes = signal<PedidoReciente[]>([]);
  productosStockBajo = signal<ProductoStockBajo[]>([]);
  topProductos = signal<any[]>([]);

  cargando = signal(true);
  datosDisponibles = signal(false);
  fechaActual = new Date();

  totalPedidosRecientes = computed(() => this.pedidosRecientes().length);
  totalProductosStockBajo = computed(() => this.productosStockBajo().length);

  ngOnInit(): void {
    this.cargarDatos();
  }

  cargarDatos(): void {
    this.cargando.set(true);
    this.adminService.getDashboardStats().subscribe({
      next: (data) => {
        this.estadisticas.set({
          totalProductos: data.totalProductos,
          pedidosHoy: data.totalPedidosDia,
          pedidosMes: data.totalPedidosMes,
          totalPedidos: data.totalPedidos,
          totalClientes: data.totalUsuarios,
          ventasHoy: data.ingresoTotalDia,
          ventasMes: data.ingresosTotalMes,
          ventasTotales: data.ingresosTotales,
          pedidosPendientes: data.pedidosPendientes,
          productosStockBajo: data.stockBajo
        });

        if (data.ultimosPedidos) {
          this.pedidosRecientes.set(data.ultimosPedidos.map((p: any) => ({
            id: p.id,
            numeroPedido: p.numeroPedido,
            cliente: p.dirDestinatario || 'Cliente',
            fecha: p.creadoEn,
            total: p.total,
            estado: p.estado as EstadoPedido
          })));
        }

        if (data.topProductos) {
          this.topProductos.set(data.topProductos);
        }

        this.datosDisponibles.set(true);
        this.cargando.set(false);

        //datos para el grafico
        if (this.esNavegador) {

          if (data.ingresosMensuales && data.ingresosMensuales.length === 12) {
            this.barChartData = {
              ...this.barChartData,
              datasets: [
                {
                  ...this.barChartData.datasets[0],
                  data: data.ingresosMensuales,
                },
              ],
            };
          }
        } else return;

      },
      error: () => {
        this.cargando.set(false);
      }
    });


  }

  obtenerEstadoTexto(estado: EstadoPedido): string {
    const estados: Record<EstadoPedido, string> = {
      PENDIENTE: 'Pendiente',
      CONFIRMADO: 'Confirmado',
      EN_PREPARACION: 'En preparación',
      ENVIADO: 'Enviado',
      ENTREGADO: 'Entregado',
      CANCELADO: 'Cancelado'
    };

    return estados[estado] || estado;
  }
}
