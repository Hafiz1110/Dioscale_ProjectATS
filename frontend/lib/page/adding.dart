import 'package:flutter/material.dart';
import 'package:project_rpl3/app_theme.dart';
import 'package:project_rpl3/api/api.dart';

class AddingPage extends StatefulWidget {
  final Category? category;
  final String token;

  const AddingPage({super.key, required this.token, this.category});

  @override
  State<AddingPage> createState() => _AddingPageState();
}

class _AddingPageState extends State<AddingPage> {
  final _formKey = GlobalKey<FormState>();
  late final TextEditingController _nameController;
  late final TextEditingController _descriptionController;
  bool _saving = false;

  bool get _isEditing => widget.category != null;

  @override
  void initState() {
    super.initState();
    _nameController = TextEditingController(
      text: widget.category?.name ?? '',
    );
    _descriptionController = TextEditingController(
      text: widget.category?.descriptionText ?? '',
    );
  }

  @override
  void dispose() {
    _nameController.dispose();
    _descriptionController.dispose();
    super.dispose();
  }

  Future<void> _save() async {
    if (!_formKey.currentState!.validate()) return;
    setState(() => _saving = true);
    try {
      if (_isEditing) {
        await ApiService.updateCategory(
          id: widget.category!.id,
          name: _nameController.text.trim(),
          descriptionText: _descriptionController.text.trim(),
          token: widget.token,
        );
      } else {
        await ApiService.createCategory(
          name: _nameController.text.trim(),
          descriptionText: _descriptionController.text.trim(),
          token: widget.token,
        );
      }
      if (!mounted) return;
      Navigator.pop(context, true);
    } catch (error) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(
            'Gagal ${_isEditing ? 'mengubah' : 'membuat'} kategori: $error',
          ),
        ),
      );
    } finally {
      if (mounted) setState(() => _saving = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: Text(_isEditing ? 'Ubah kategori' : 'Tambah kategori'),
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
                    TextFormField(
                      controller: _nameController,
                      decoration: const InputDecoration(
                        labelText: 'Nama kategori',
                      ),
                      validator: _required,
                    ),
                    const SizedBox(height: 14),
                    TextFormField(
                      controller: _descriptionController,
                      maxLength: 255,
                      maxLines: 3,
                      decoration: const InputDecoration(
                        labelText: 'Deskripsi kategori',
                      ),
                      validator: _required,
                    ),
                    const SizedBox(height: 20),
                    FilledButton(
                      onPressed: _saving ? null : _save,
                      child: _saving
                          ? const SizedBox(
                              height: 20,
                              width: 20,
                              child: CircularProgressIndicator(
                                strokeWidth: 2,
                                color: AppColors.primaryBackground,
                              ),
                            )
                          : Text(_isEditing ? 'Simpan perubahan' : 'Simpan'),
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
}

Future<bool> showCategoryDialog(
  BuildContext context, {
  Category? category,
  required String token,
}) async {
  final result = await Navigator.push<bool>(
    context,
    MaterialPageRoute(
      builder: (_) => AddingPage(category: category, token: token),
    ),
  );
  return result ?? false;
}
