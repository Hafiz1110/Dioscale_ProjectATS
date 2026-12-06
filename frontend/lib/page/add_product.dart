import 'package:flutter/material.dart';
import 'package:image_picker/image_picker.dart';
import 'package:project_rpl3/app_theme.dart';
import 'package:project_rpl3/api/api.dart';

class AddProductPage extends StatefulWidget {
  final String token;

  const AddProductPage({super.key, required this.token});

  @override
  State<AddProductPage> createState() => _AddProductPageState();
}

class _AddProductPageState extends State<AddProductPage> {
  final _formKey = GlobalKey<FormState>();
  final _nameController = TextEditingController();
  final _descriptionController = TextEditingController();
  final _priceController = TextEditingController();
  final _stockController = TextEditingController(text: '1');
  final _picker = ImagePicker();
  List<Category> _categories = [];
  int? _selectedCategoryId;
  XFile? _image;
  bool _loadingCategories = true;
  bool _saving = false;
  String? _categoryError;

  @override
  void initState() {
    super.initState();
    _loadCategories();
  }

  @override
  void dispose() {
    _nameController.dispose();
    _descriptionController.dispose();
    _priceController.dispose();
    _stockController.dispose();
    super.dispose();
  }

  Future<void> _loadCategories() async {
    try {
      final categories = await ApiService.getCategories();
      if (!mounted) return;
      setState(() {
        _categories = categories;
        _selectedCategoryId ??= categories.isEmpty ? null : categories.first.id;
        _categoryError = null;
      });
    } catch (error) {
      if (!mounted) return;
      setState(() => _categoryError = error.toString());
    } finally {
      if (mounted) setState(() => _loadingCategories = false);
    }
  }

  Future<void> _createCategory() async {
    final input = await _askCategoryDetails(context);
    if (input == null || !mounted) return;
    try {
      final category = await ApiService.createCategory(
        name: input.name,
        descriptionText: input.description,
        token: widget.token,
      );
      if (!mounted) return;
      setState(() {
        _categories = [category, ..._categories];
        _selectedCategoryId = category.id;
      });
    } catch (error) {
      if (!mounted) return;
      ScaffoldMessenger.of(
        context,
      ).showSnackBar(SnackBar(content: Text('Gagal membuat kategori: $error')));
    }
  }

  Future<void> _pickImage() async {
    try {
      final image = await _picker.pickImage(source: ImageSource.gallery);
      if (mounted && image != null) setState(() => _image = image);
    } catch (error) {
      if (!mounted) return;
      ScaffoldMessenger.of(
        context,
      ).showSnackBar(SnackBar(content: Text('Gagal memilih gambar: $error')));
    }
  }

  Future<void> _save() async {
    if (!_formKey.currentState!.validate()) return;
    final categoryId = _selectedCategoryId;
    if (categoryId == null) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Pilih atau buat kategori terlebih dahulu')),
      );
      return;
    }
    setState(() => _saving = true);
    try {
      await ApiService.createProduct(
        token: widget.token,
        categoryId: categoryId,
        name: _nameController.text.trim(),
        description: _descriptionController.text.trim(),
        price: int.parse(_priceController.text.trim()),
        stock: int.parse(_stockController.text.trim()),
        image: _image,
      );
      if (!mounted) return;
      Navigator.pop(context, true);
    } catch (error) {
      if (!mounted) return;
      ScaffoldMessenger.of(
        context,
      ).showSnackBar(SnackBar(content: Text('Gagal membuat produk: $error')));
    } finally {
      if (mounted) setState(() => _saving = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Tambah produk'),
        foregroundColor: AppColors.secondary,
      ),
      body: SafeArea(
        child: Center(
          child: SingleChildScrollView(
            padding: const EdgeInsets.all(20),
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 560),
              child: Form(
                key: _formKey,
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    if (_loadingCategories)
                      const LinearProgressIndicator()
                    else if (_categories.isEmpty)
                      OutlinedButton.icon(
                        onPressed: _saving ? null : _createCategory,
                        icon: const Icon(Icons.add),
                        label: const Text('Buat kategori'),
                      )
                    else
                      Row(
                        children: [
                          Expanded(
                            child: DropdownButtonFormField<int>(
                              value: _selectedCategoryId,
                              decoration: const InputDecoration(
                                labelText: 'Kategori',
                              ),
                              items: _categories
                                  .map(
                                    (category) => DropdownMenuItem(
                                      value: category.id,
                                      child: Text(category.name),
                                    ),
                                  )
                                  .toList(),
                              onChanged: _saving
                                  ? null
                                  : (value) => setState(
                                      () => _selectedCategoryId = value,
                                    ),
                            ),
                          ),
                          const SizedBox(width: 8),
                          IconButton(
                            tooltip: 'Buat kategori',
                            onPressed: _saving ? null : _createCategory,
                            icon: const Icon(Icons.add_circle_outline),
                          ),
                        ],
                      ),
                    if (_categoryError != null) ...[
                      const SizedBox(height: 8),
                      Text(
                        'Gagal memuat kategori: $_categoryError',
                        style: TextStyle(color: Theme.of(context).colorScheme.error),
                      ),
                      TextButton(
                        onPressed: _loadingCategories ? null : _loadCategories,
                        child: const Text('Coba lagi'),
                      ),
                    ],
                    const SizedBox(height: 14),
                    TextFormField(
                      controller: _nameController,
                      decoration: const InputDecoration(
                        labelText: 'Nama produk',
                      ),
                      validator: _required,
                    ),
                    const SizedBox(height: 14),
                    TextFormField(
                      controller: _descriptionController,
                      maxLength: 255,
                      maxLines: 3,
                      decoration: const InputDecoration(
                        labelText: 'Deskripsi (opsional)',
                      ),
                    ),
                    const SizedBox(height: 14),
                    TextFormField(
                      controller: _priceController,
                      keyboardType: TextInputType.number,
                      decoration: const InputDecoration(
                        labelText: 'Harga (Rp)',
                      ),
                      validator: _nonNegativeInteger,
                    ),
                    const SizedBox(height: 14),
                    TextFormField(
                      controller: _stockController,
                      keyboardType: TextInputType.number,
                      decoration: const InputDecoration(labelText: 'Stok'),
                      validator: _nonNegativeInteger,
                    ),
                    const SizedBox(height: 16),
                    OutlinedButton.icon(
                      onPressed: _saving ? null : _pickImage,
                      icon: const Icon(Icons.image_outlined),
                      label: Text(_image?.name ?? 'Pilih gambar (opsional)'),
                    ),
                    const SizedBox(height: 20),
                    FilledButton(
                      onPressed: _saving || _loadingCategories ? null : _save,
                      child: _saving
                          ? const SizedBox(
                              height: 20,
                              width: 20,
                              child: CircularProgressIndicator(
                                strokeWidth: 2,
                                color: AppColors.primaryBackground,
                              ),
                            )
                          : const Text('Simpan produk'),
                    ),
                  ],
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }

  String? _required(String? value) =>
      value == null || value.trim().isEmpty ? 'Field wajib diisi' : null;

  String? _nonNegativeInteger(String? value) {
    final number = int.tryParse(value?.trim() ?? '');
    return number == null || number < 0
        ? 'Masukkan angka nol atau lebih'
        : null;
  }
}

class _CategoryInput {
  final String name;
  final String description;

  const _CategoryInput(this.name, this.description);
}

Future<_CategoryInput?> _askCategoryDetails(BuildContext context) async {
  final formKey = GlobalKey<FormState>();
  final nameController = TextEditingController();
  final descriptionController = TextEditingController();

  try {
    return await showDialog<_CategoryInput>(
      context: context,
      builder: (dialogContext) => AlertDialog(
        title: const Text('Buat kategori'),
        content: Form(
          key: formKey,
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              TextFormField(
                controller: nameController,
                decoration: const InputDecoration(labelText: 'Nama kategori'),
                validator: (value) => value == null || value.trim().isEmpty
                    ? 'Nama kategori wajib diisi'
                    : null,
              ),
              TextFormField(
                controller: descriptionController,
                decoration: const InputDecoration(
                  labelText: 'Deskripsi kategori',
                ),
                validator: (value) => value == null || value.trim().isEmpty
                    ? 'Deskripsi kategori wajib diisi'
                    : null,
              ),
            ],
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
              Navigator.pop(
                dialogContext,
                _CategoryInput(
                  nameController.text.trim(),
                  descriptionController.text.trim(),
                ),
              );
            },
            child: const Text('Simpan'),
          ),
        ],
      ),
    );
  } finally {
    nameController.dispose();
    descriptionController.dispose();
  }
}
