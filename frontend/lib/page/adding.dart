import 'package:flutter/material.dart';
import 'package:project_rpl3/api/api.dart';

class AddingPage extends StatefulWidget {
  final Post? post;

  const AddingPage({super.key, this.post});

  @override
  State<AddingPage> createState() => _AddingPageState();
}

class _AddingPageState extends State<AddingPage> {
  late final TextEditingController _titleController;
  late final TextEditingController _contentController;
  late final TextEditingController _categoryController;
  late final TextEditingController _authorController;

  bool get _isEditing => widget.post != null;

  @override
  void initState() {
    super.initState();
    _titleController = TextEditingController(text: widget.post?.title ?? '');
    _contentController = TextEditingController(
      text: widget.post?.content ?? '',
    );
    _categoryController = TextEditingController(
      text: (widget.post?.categoryId ?? 1).toString(),
    );
    _authorController = TextEditingController(text: widget.post?.author ?? '');
  }

  Future<void> _savePost() async {
    final title = _titleController.text.trim();
    final content = _contentController.text.trim();
    final categoryId = int.tryParse(_categoryController.text.trim());
    final author = _authorController.text.trim();

    if (title.isEmpty ||
        content.isEmpty ||
        categoryId == null ||
        author.isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Semua field harus diisi 🗿')),
      );
      return;
    }

    try {
      if (_isEditing) {
        await ApiService.updatePost(
          id: widget.post!.id,
          title: title,
          content: content,
          categoryId: categoryId,
          author: author,
        );
      } else {
        await ApiService.createPost(
          title: title,
          content: content,
          categoryId: categoryId,
          author: author,
        );
      }

      if (!mounted) return;
      Navigator.pop(context, true);
    } catch (error) {
      if (!mounted) return;
      ScaffoldMessenger.of(
        context,
      ).showSnackBar(SnackBar(content: Text('Gagal menyimpan post: $error')));
    }
  }

  // nyoooooon

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: Text(_isEditing ? 'Edit Post' : 'Tambah Post'),
        backgroundColor: Colors.blue,
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(20),
        child: Column(
          children: [
            TextField(
              controller: _titleController,
              decoration: const InputDecoration(labelText: 'Judul'),
            ),
            const SizedBox(height: 12),
            TextField(
              controller: _contentController,
              maxLines: 5,
              decoration: const InputDecoration(labelText: 'Konten'),
            ),
            const SizedBox(height: 12),
            TextField(
              controller: _categoryController,
              keyboardType: TextInputType.number,
              decoration: const InputDecoration(
                labelText: 'Category ID',
                border: OutlineInputBorder(),
              ),
            ),
            const SizedBox(height: 12),
            TextField(
              controller: _authorController,
              textInputAction: TextInputAction.done,
              decoration: const InputDecoration(
                labelText: 'Nama author',
                border: OutlineInputBorder(),
              ),
            ),
            const SizedBox(height: 24),
            SizedBox(
              width: double.infinity,
              child: ElevatedButton(
                onPressed: _savePost,
                child: Text(_isEditing ? 'Update' : 'Simpan'),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

Future<bool> showCategoryDialog(
  BuildContext context, {
  Category? category,
}) async {
  final nameController = TextEditingController();
  nameController.text = category?.name ?? '';
  final isEditing = category != null;

  try {
    final result = await showDialog<bool>(
      context: context,
      builder: (dialogContext) {
        return AlertDialog(
          title: Text(isEditing ? 'Edit Kategori' : 'Tambah Kategori'),
          content: TextField(
            controller: nameController,
            decoration: const InputDecoration(labelText: 'Nama kategori'),
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.pop(dialogContext, false),
              child: const Text('Batal'),
            ),
            ElevatedButton(
              onPressed: () async {
                final name = nameController.text.trim();
                if (name.isEmpty) return;

                try {
                  if (isEditing) {
                    await ApiService.updateCategory(
                      id: category.id,
                      name: name,
                    );
                  } else {
                    await ApiService.createCategory(name: name);
                  }
                  if (dialogContext.mounted) {
                    Navigator.pop(dialogContext, true);
                  }
                } catch (error) {
                  if (!dialogContext.mounted) return;
                  ScaffoldMessenger.of(dialogContext).showSnackBar(
                    SnackBar(
                      content: Text(
                        'Gagal ${isEditing ? 'mengubah' : 'menambah'} kategori: $error',
                      ),
                    ),
                  );
                }
              },
              child: Text(isEditing ? 'Update' : 'Simpan'),
            ),
          ],
        );
      },
    );

    return result ?? false;
  } finally {
    nameController.dispose();
  }
}
