import 'package:flutter/material.dart';
import 'package:project_rpl3/app_theme.dart';
import 'package:project_rpl3/api/api.dart';

class OrderPage extends StatefulWidget {
  final String token;
  final bool isAdmin;

  const OrderPage({super.key, required this.token, required this.isAdmin});

  @override
  State<OrderPage> createState() => _OrderPageState();
}

class _OrderPageState extends State<OrderPage> {
  List<Order> _orders = [];
  bool _loading = true;
  String? _error;

  @override
  void initState() {
    super.initState();
    _loadOrders();
  }

  Future<void> _loadOrders() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final orders = await ApiService.getOrders(token: widget.token);
      if (!mounted) return;
      setState(() => _orders = orders.where((order) => order.productId == null).toList());
    } catch (error) {
      if (!mounted) return;
      setState(() => _error = error.toString());
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _createCustomOrder() async {
    final details = await _showCustomOrderForm(context);
    if (details == null || !mounted) return;
    try {
      await ApiService.createOrder(
        token: widget.token,
        projectName: details.projectName,
        description: details.description,
        scale: details.scale,
      );
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Custom order berhasil dikirim')),
      );
      await _loadOrders();
    } catch (error) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Gagal mengirim custom order: $error')),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    return Column(
      children: [
        Padding(
          padding: const EdgeInsets.fromLTRB(16, 16, 16, 8),
          child: Row(
            children: [
              Expanded(
                child: Text(
                  widget.isAdmin
                      ? 'Semua Custom Order'
                      : 'Custom Order Saya',
                  style: Theme.of(context).textTheme.titleLarge?.copyWith(
                    color: AppColors.secondary,
                    fontWeight: FontWeight.w700,
                  ),
                ),
              ),
              if (!widget.isAdmin)
                FilledButton.icon(
                  onPressed: _createCustomOrder,
                  icon: const Icon(Icons.add),
                  label: const Text('Buat'),
                ),
            ],
          ),
        ),
        Expanded(
          child: RefreshIndicator(
            onRefresh: _loadOrders,
            child: _buildOrdersBody(),
          ),
        ),
      ],
    );
  }

  Widget _buildOrdersBody() {
    if (_loading && _orders.isEmpty) {
      return const Center(child: CircularProgressIndicator());
    }
    if (_error != null && _orders.isEmpty) {
      return ListView(
        physics: const AlwaysScrollableScrollPhysics(),
        children: [
          const SizedBox(height: 140),
          const Icon(Icons.cloud_off, size: 52),
          const SizedBox(height: 12),
          Center(
            child: Text(
              'Gagal memuat custom order\n$_error',
              textAlign: TextAlign.center,
            ),
          ),
          Center(
            child: TextButton(
              onPressed: _loadOrders,
              child: const Text('Coba lagi'),
            ),
          ),
        ],
      );
    }
    if (_orders.isEmpty) {
      return ListView(
        physics: const AlwaysScrollableScrollPhysics(),
        children: [
          const SizedBox(height: 140),
          const Icon(
            Icons.design_services_outlined,
            size: 64,
            color: AppColors.textMuted,
          ),
          const SizedBox(height: 12),
          Center(
            child: Text(
              widget.isAdmin
                  ? 'Belum ada custom order'
                  : 'Kamu belum membuat custom order',
            ),
          ),
          if (!widget.isAdmin)
            Center(
              child: TextButton.icon(
                onPressed: _createCustomOrder,
                icon: const Icon(Icons.add),
                label: const Text('Buat custom order'),
              ),
            ),
        ],
      );
    }

    return ListView.separated(
      physics: const AlwaysScrollableScrollPhysics(),
      padding: const EdgeInsets.fromLTRB(16, 8, 16, 24),
      itemCount: _orders.length,
      separatorBuilder: (_, _) => const SizedBox(height: 12),
      itemBuilder: (context, index) => _orderCard(_orders[index]),
    );
  }

  Widget _orderCard(Order order) {
    final date = order.createdAt;
    final dateText = date == null
        ? null
        : '${date.day.toString().padLeft(2, '0')}/'
              '${date.month.toString().padLeft(2, '0')}/${date.year}';

    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Expanded(
                  child: Text(
                    order.projectName,
                    style: Theme.of(context).textTheme.titleMedium?.copyWith(
                      color: AppColors.secondary,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                ),
                Text(
                  '#${order.id}',
                  style: const TextStyle(
                    color: AppColors.accent,
                    fontWeight: FontWeight.w700,
                  ),
                ),
              ],
            ),
            if (widget.isAdmin && order.username.isNotEmpty) ...[
              const SizedBox(height: 8),
              _orderInfo(Icons.person_outline, order.username),
            ],
            if (order.description?.isNotEmpty == true) ...[
              const SizedBox(height: 8),
              _orderInfo(Icons.notes, order.description!),
            ],
            if (order.scale?.isNotEmpty == true) ...[
              const SizedBox(height: 8),
              _orderInfo(Icons.straighten, 'Skala ${order.scale}'),
            ],
            if (order.productName?.isNotEmpty == true) ...[
              const SizedBox(height: 8),
              _orderInfo(Icons.inventory_2_outlined, order.productName!),
            ],
            if (dateText != null) ...[
              const SizedBox(height: 8),
              _orderInfo(Icons.calendar_today_outlined, dateText),
            ],
            if (order.price != null) ...[
              const SizedBox(height: 8),
              _orderInfo(Icons.payments_outlined, 'Rp ${order.price}'),
            ],
          ],
        ),
      ),
    );
  }

  Widget _orderInfo(IconData icon, String text) {
    return Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Icon(icon, size: 18, color: AppColors.accent),
        const SizedBox(width: 8),
        Expanded(
          child: Text(
            text,
            style: const TextStyle(color: AppColors.textMuted),
          ),
        ),
      ],
    );
  }
}

class _CustomOrderDetails {
  final String projectName;
  final String description;
  final String scale;

  const _CustomOrderDetails(this.projectName, this.description, this.scale);
}

Future<_CustomOrderDetails?> _showCustomOrderForm(BuildContext context) async {
  final formKey = GlobalKey<FormState>();
  final projectController = TextEditingController();
  final descriptionController = TextEditingController();
  final scaleController = TextEditingController();

  try {
    return await showModalBottomSheet<_CustomOrderDetails>(
      context: context,
      isScrollControlled: true,
      useSafeArea: true,
      builder: (sheetContext) => Padding(
        padding: EdgeInsets.fromLTRB(
          20,
          16,
          20,
          MediaQuery.viewInsetsOf(sheetContext).bottom + 20,
        ),
        child: Form(
          key: formKey,
          child: SingleChildScrollView(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Text(
                  'Ajukan Custom Order',
                  style: Theme.of(sheetContext).textTheme.titleLarge?.copyWith(
                    color: AppColors.secondary,
                    fontWeight: FontWeight.w700,
                  ),
                ),
                const SizedBox(height: 16),
                TextFormField(
                  controller: projectController,
                  maxLength: 150,
                  decoration: const InputDecoration(labelText: 'Nama proyek'),
                  validator: (value) => value == null || value.trim().isEmpty
                      ? 'Nama proyek wajib diisi'
                      : null,
                ),
                const SizedBox(height: 12),
                TextFormField(
                  controller: descriptionController,
                  maxLength: 255,
                  maxLines: 3,
                  decoration: const InputDecoration(
                    labelText: 'Deskripsi kebutuhan',
                  ),
                ),
                const SizedBox(height: 12),
                TextFormField(
                  controller: scaleController,
                  maxLength: 50,
                  decoration: const InputDecoration(
                    labelText: 'Skala (opsional)',
                    hintText: 'Contoh: 1:24',
                  ),
                ),
                const SizedBox(height: 12),
                FilledButton(
                  onPressed: () {
                    if (!formKey.currentState!.validate()) return;
                    Navigator.pop(
                      sheetContext,
                      _CustomOrderDetails(
                        projectController.text.trim(),
                        descriptionController.text.trim(),
                        scaleController.text.trim(),
                      ),
                    );
                  },
                  child: const Text('Kirim custom order'),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  } finally {
    projectController.dispose();
    descriptionController.dispose();
    scaleController.dispose();
  }
}