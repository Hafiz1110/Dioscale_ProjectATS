import 'package:flutter/material.dart';
import 'package:project_rpl3/app_theme.dart';
import 'package:project_rpl3/api/api.dart';
import 'package:project_rpl3/page/add_product.dart';
import 'package:project_rpl3/page/login.dart';
import 'package:project_rpl3/page/order.dart';

class HomePage extends StatefulWidget {
  final AuthSession session;

  const HomePage({super.key, required this.session});

  @override
  State<HomePage> createState() => _HomePageState();
}

class _HomePageState extends State<HomePage> {
  int _selectedTab = 0;
  int _catalogVersion = 0;

  bool get _isAdmin => widget.session.user.role == 'admin';

  Future<void> _addProduct() async {
    final added = await Navigator.push<bool>(
      context,
      MaterialPageRoute(
        builder: (_) => AddProductPage(token: widget.session.token),
      ),
    );
    if (added == true) {
      setState(() => _catalogVersion++);
    }
  }

  Future<void> _logout() async {
    await Navigator.pushAndRemoveUntil(
      context,
      MaterialPageRoute(builder: (_) => const LoginPage()),
      (route) => false,
    );
  }

  @override
  Widget build(BuildContext context) {
    final isProductsTab = _selectedTab == 0;
    return Scaffold(
      appBar: AppBar(
        title: Text(isProductsTab ? 'Dioscale' : 'Custom Order'),
        titleTextStyle: const TextStyle(
          color: AppColors.secondary,
          fontSize: 20,
          fontWeight: FontWeight.w700,
        ),
        actions: [
          IconButton(
            tooltip: 'Keluar',
            onPressed: _logout,
            icon: const Icon(Icons.logout),
          ),
        ],
      ),
      body: IndexedStack(
        index: _selectedTab,
        children: [
          _ProductsTab(
            key: ValueKey(_catalogVersion),
            token: widget.session.token,
            isAdmin: _isAdmin,
          ),
          OrderPage(token: widget.session.token, isAdmin: _isAdmin),
        ],
      ),
      bottomNavigationBar: NavigationBar(
        selectedIndex: _selectedTab,
        onDestinationSelected: (index) {
          setState(() => _selectedTab = index);
        },
        destinations: const [
          NavigationDestination(
            icon: Icon(Icons.storefront_outlined),
            selectedIcon: Icon(Icons.storefront),
            label: 'Produk',
          ),
          NavigationDestination(
            icon: Icon(Icons.design_services_outlined),
            selectedIcon: Icon(Icons.design_services),
            label: 'Custom Order',
          ),
        ],
      ),
      floatingActionButton: _isAdmin && isProductsTab
          ? FloatingActionButton.extended(
              onPressed: _addProduct,
              icon: const Icon(Icons.add),
              label: const Text('Tambah produk'),
            )
          : null,
    );
  }
}

class _ProductsTab extends StatefulWidget {
  final String token;
  final bool isAdmin;

  const _ProductsTab({super.key, required this.token, required this.isAdmin});

  @override
  State<_ProductsTab> createState() => _ProductsTabState();
}

class _ProductsTabState extends State<_ProductsTab> {
  List<Product> _products = [];
  List<Category> _categories = [];
  int? _selectedCategoryId;
  bool _loading = true;
  String? _error;

  @override
  void initState() {
    super.initState();
    _loadCatalog();
  }

  Future<void> _loadCatalog() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final categories = await ApiService.getCategories();
      if (!mounted) return;
      setState(() {
        _categories = categories;
      });
    } catch (error) {
      if (!mounted) return;
      setState(() => _error = error.toString());
    }
    await _loadProducts();
  }

  Future<void> _selectCategory(int? categoryId) async {
    if (_selectedCategoryId == categoryId) return;
    setState(() => _selectedCategoryId = categoryId);
    await _loadProducts();
  }

  Future<void> _loadProducts() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final products = await ApiService.getProducts(
        categoryId: _selectedCategoryId,
      );
      if (!mounted) return;
      setState(() => _products = products);
    } catch (error) {
      if (!mounted) return;
      setState(() => _error = error.toString());
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _createProductOrder(Product product) async {
    final quantity = await _askProductPurchase(context, product);
    if (quantity == null || !mounted) return;
    try {
      await ApiService.createOrder(
        token: widget.token,
        productId: product.id,
        projectName: product.name,
        quantity: quantity,
        simulatePayment: true,
      );
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Pembelian simulasi berhasil')),
      );
      await _loadProducts();
    } catch (error) {
      if (!mounted) return;
      ScaffoldMessenger.of(
        context,
      ).showSnackBar(SnackBar(content: Text('Pesanan gagal: $error')));
    }
  }

  @override
  Widget build(BuildContext context) {
    return Column(
      children: [
        if (_categories.isNotEmpty)
          SizedBox(
            height: 64,
            child: ListView(
              scrollDirection: Axis.horizontal,
              padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
              children: [
                _categoryChip(label: 'Semua', categoryId: null),
                for (final category in _categories)
                  _categoryChip(label: category.name, categoryId: category.id),
              ],
            ),
          ),
        Expanded(
          child: RefreshIndicator(
            onRefresh: _loadCatalog,
            child: _buildProductBody(),
          ),
        ),
      ],
    );
  }

  Widget _categoryChip({required String label, required int? categoryId}) {
    return Padding(
      padding: const EdgeInsets.only(right: 8),
      child: ChoiceChip(
        label: Text(label),
        selected: _selectedCategoryId == categoryId,
        onSelected: (_) => _selectCategory(categoryId),
      ),
    );
  }

  Widget _buildProductBody() {
    if (_loading && _products.isEmpty) {
      return const Center(child: CircularProgressIndicator());
    }
    if (_error != null && _products.isEmpty) {
      return ListView(
        physics: const AlwaysScrollableScrollPhysics(),
        children: [
          const SizedBox(height: 140),
          const Icon(Icons.cloud_off, size: 52),
          const SizedBox(height: 12),
          Center(
            child: Text(
              'Gagal memuat produk\n$_error',
              textAlign: TextAlign.center,
            ),
          ),
          Center(
            child: TextButton(
              onPressed: _loadCatalog,
              child: const Text('Coba lagi'),
            ),
          ),
        ],
      );
    }
    if (_products.isEmpty) {
      return ListView(
        physics: const AlwaysScrollableScrollPhysics(),
        children: const [
          SizedBox(height: 150),
          Icon(
            Icons.inventory_2_outlined,
            size: 64,
            color: AppColors.textMuted,
          ),
          SizedBox(height: 12),
          Center(child: Text('Belum ada produk pada kategori ini')),
        ],
      );
    }

    return LayoutBuilder(
      builder: (context, constraints) {
        final columns = constraints.maxWidth >= 900
            ? 3
            : constraints.maxWidth >= 600
            ? 2
            : 1;
        if (columns == 1) {
          return ListView.builder(
            physics: const AlwaysScrollableScrollPhysics(),
            padding: const EdgeInsets.all(16),
            itemCount: _products.length,
            itemBuilder: (_, index) => _productCard(_products[index]),
          );
        }

        return GridView.builder(
          physics: const AlwaysScrollableScrollPhysics(),
          padding: const EdgeInsets.all(16),
          gridDelegate: SliverGridDelegateWithFixedCrossAxisCount(
            crossAxisCount: columns,
            crossAxisSpacing: 16,
            mainAxisSpacing: 16,
            childAspectRatio: 0.65,
          ),
          itemCount: _products.length,
          itemBuilder: (_, index) => _productCard(_products[index]),
        );
      },
    );
  }

  Widget _productCard(Product product) {
    return Card(
      clipBehavior: Clip.antiAlias,
      margin: const EdgeInsets.only(bottom: 12),
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(18),
        side: BorderSide(color: AppColors.secondary.withValues(alpha: 0.10)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          SizedBox(
            height: 190,
            child: product.imageUrl == null || product.imageUrl!.isEmpty
                ? const ColoredBox(
                    color: AppColors.brand,
                    child: Icon(
                      Icons.view_in_ar_rounded,
                      size: 72,
                      color: AppColors.secondary,
                    ),
                  )
                : Image.network(
                    product.imageUrl!,
                    fit: BoxFit.cover,
                    errorBuilder: (_, error, stackTrace) => const ColoredBox(
                      color: AppColors.brand,
                      child: Icon(
                        Icons.broken_image_outlined,
                        size: 60,
                        color: AppColors.secondary,
                      ),
                    ),
                  ),
          ),
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 12, 16, 14),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  product.categoryName,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: const TextStyle(
                    color: AppColors.accent,
                    fontWeight: FontWeight.w600,
                  ),
                ),
                const SizedBox(height: 4),
                Text(
                  product.name,
                  maxLines: 2,
                  overflow: TextOverflow.ellipsis,
                  style: Theme.of(context).textTheme.titleMedium?.copyWith(
                    fontWeight: FontWeight.bold,
                  ),
                ),
                if (product.description?.isNotEmpty == true) ...[
                  const SizedBox(height: 4),
                  Text(
                    product.description!,
                    maxLines: 2,
                    overflow: TextOverflow.ellipsis,
                    style: const TextStyle(color: AppColors.textMuted),
                  ),
                ],
                const SizedBox(height: 12),
                Text(
                  'Rp ${product.price}',
                  style: const TextStyle(
                    color: AppColors.secondary,
                    fontSize: 18,
                    fontWeight: FontWeight.w800,
                  ),
                ),
                const SizedBox(height: 8),
                Row(
                  children: [
                    Expanded(
                      child: Text(
                        'Stok: ${product.stock}',
                        style: TextStyle(
                          color: product.stock > 0
                              ? AppColors.textMuted
                              : Colors.red.shade300,
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                    ),
                    if (!widget.isAdmin)
                      FilledButton.tonal(
                        onPressed: product.stock > 0
                            ? () => _createProductOrder(product)
                            : null,
                        child: const Text('Pesan'),
                      ),
                  ],
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

Future<int?> _askProductPurchase(BuildContext context, Product product) async {
  final formKey = GlobalKey<FormState>();
  var quantity = 1;

  return showDialog<int>(
    context: context,
    builder: (dialogContext) => StatefulBuilder(
      builder: (context, setDialogState) => AlertDialog(
        title: const Text('Beli produk'),
        content: Form(
          key: formKey,
          child: SingleChildScrollView(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  product.name,
                  style: Theme.of(context).textTheme.titleMedium,
                ),
                const SizedBox(height: 8),
                Text('Harga satuan: Rp ${product.price}'),
                Text('Stok tersedia: ${product.stock}'),
                const SizedBox(height: 12),
                TextFormField(
                  initialValue: '1',
                  decoration: const InputDecoration(
                    labelText: 'Jumlah beli',
                    suffixText: 'pcs',
                  ),
                  keyboardType: TextInputType.number,
                  onChanged: (value) {
                    setDialogState(() => quantity = int.tryParse(value) ?? 0);
                  },
                  validator: (value) {
                    final amount = int.tryParse(value?.trim() ?? '');
                    if (amount == null || amount < 1) {
                      return 'Masukkan jumlah minimal 1';
                    }
                    if (amount > product.stock) {
                      return 'Jumlah melebihi stok tersedia';
                    }
                    return null;
                  },
                ),
                const SizedBox(height: 12),
                Text(
                  'Total: Rp ${product.price * quantity}',
                  style: Theme.of(context).textTheme.titleMedium?.copyWith(
                    fontWeight: FontWeight.w700,
                  ),
                ),
                const SizedBox(height: 4),
                const Text('Pembayaran simulasi langsung berhasil.'),
              ],
            ),
          ),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(dialogContext),
            child: const Text('Batal'),
          ),
          FilledButton(
            onPressed: () {
              if (!formKey.currentState!.validate()) return;
              Navigator.pop(dialogContext, quantity);
            },
            child: const Text('Bayar sekarang'),
          ),
        ],
      ),
    ),
  );
}
