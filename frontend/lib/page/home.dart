import 'package:flutter/material.dart';
import 'package:project_rpl3/api/api.dart';
import 'package:project_rpl3/page/adding.dart';

class HomePage extends StatefulWidget {
  const HomePage({super.key});

  @override
  State<HomePage> createState() => _HomePageState();
}

class _HomePageState extends State<HomePage> {
  List<Category> _categories = [];
  List<Post> _posts = [];
  int? _selectedCategoryId;

  @override
  void initState() {
    super.initState();
    _loadCategories();
  }

  Future<void> _loadCategories() async {
    if (!mounted) return;

    try {
      final categories = await ApiService.getCategories();
      if (!mounted) return;
      setState(() {
        _categories = categories;
        _selectedCategoryId = categories.isEmpty ? null : categories.first.id;
      });
      await _loadPosts(categoryId: _selectedCategoryId);
    } catch (nasigoreng) {
      if (!mounted) return;
      ScaffoldMessenger.of(
        context,
      ).showSnackBar(SnackBar(content: Text('Gagal load data: $nasigoreng')));
    }
  }

  Future<void> _loadPosts({int? categoryId}) async {
    if (!mounted) return;

    try {
      final posts = await ApiService.getPosts(categoryId: categoryId);
      if (!mounted) return;
      setState(() {
        _posts = posts;
      });
    } catch (nasigoreng) {
      if (!mounted) return;
      ScaffoldMessenger.of(
        context,
      ).showSnackBar(SnackBar(content: Text('Gagal load data: $nasigoreng')));
    }
  }

  void _selectCategory(int categoryId) {
    setState(() {
      _selectedCategoryId = categoryId;
    });
    _loadPosts(categoryId: categoryId);
  }

  Future<void> _openAddingPage({Post? post}) async {
    final result = await Navigator.push<bool>(
      context,
      MaterialPageRoute(builder: (_) => AddingPage(post: post)),
    );

    if (result == true && mounted) {
      await _loadPosts(categoryId: _selectedCategoryId);
    }
  }

  Future<void> _openCategoryDialog() async {
    final created = await showCategoryDialog(context);
    if (created && mounted) {
      await _loadCategories();
    }
  }

  Future<void> _editCategory(Category category) async {
    final updated = await showCategoryDialog(context, category: category);
    if (updated && mounted) {
      await _loadCategories();
    }
  }

  Future<void> _deleteCategory(Category category) async {
    final confirm = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text('Hapus kategori?'),
        content: Text('Kategori "${category.name}" akan dihapus.'),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context, false),
            child: const Text('Batal'),
          ),
          TextButton(
            onPressed: () => Navigator.pop(context, true),
            child: const Text('Hapus'),
          ),
        ],
      ),
    );

    if (confirm != true) return;

    try {
      await ApiService.deleteCategory(category.id);
      if (!mounted) return;
      await _loadCategories();
    } catch (error) {
      if (!mounted) return;
      ScaffoldMessenger.of(
        context,
      ).showSnackBar(SnackBar(content: Text('Gagal hapus kategori: $error')));
    }
  }

  Future<void> _deletePost(Post post) async {
    final confirm = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text('Hapus post?'),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context, false),
            child: const Text('Batal'),
          ),
          TextButton(
            onPressed: () => Navigator.pop(context, true),
            child: const Text('Hapus'),
          ),
        ],
      ),
    );

    if (confirm != true) return;

    try {
      await ApiService.deletePost(post.id);
      if (!mounted) return;
      await _loadPosts(categoryId: _selectedCategoryId);
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(
        context,
      ).showSnackBar(SnackBar(content: Text('Gagal hapus post: $e')));
    }
  }

  // cat
  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Blorey'), backgroundColor: Colors.blue),
      body: Column(
        children: [
          SizedBox(
            height: 64,
            child: ListView.separated(
              padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
              scrollDirection: Axis.horizontal,
              itemCount: _categories.length,
              separatorBuilder: (context, index) => const SizedBox(width: 8),
              itemBuilder: (context, index) {
                final category = _categories[index];
                return Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    ChoiceChip(
                      label: Text(category.name),
                      selected: category.id == _selectedCategoryId,
                      onSelected: (_) => _selectCategory(category.id),
                    ),
                    IconButton(
                      tooltip: 'Edit category',
                      icon: const Icon(Icons.edit, size: 18),
                      onPressed: () => _editCategory(category),
                    ),
                    IconButton(
                      tooltip: 'Delete category',
                      icon: const Icon(Icons.delete, size: 18),
                      color: Colors.red,
                      onPressed: () => _deleteCategory(category),
                    ),
                  ],
                );
              },
            ),
          ),
          Expanded(
            child: _posts.isEmpty
                ? Center(
                    child: Column(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        Image.network(
                          "https://tse3.mm.bing.net/th/id/OIP.STZ05S0MQs3t9Iio5OLy0gHaFz?r=0&rs=1&pid=ImgDetMain&o=7&rm=3", // Ganti dengan URL gambar kamu
                          width: 250,
                          height: 250,
                        ),
                        const SizedBox(height: 16),
                        const Text(
                          'Ho, kosong',
                          style: TextStyle(fontSize: 18),
                        ),
                      ],
                    ),
                  )
                : ListView.builder(
                    padding: const EdgeInsets.all(16),
                    itemCount: _posts.length,
                    itemBuilder: (context, index) {
                      final post = _posts[index];
                      return Card(
                        margin: const EdgeInsets.only(bottom: 16),
                        child: Padding(
                          padding: const EdgeInsets.all(16),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Row(
                                mainAxisAlignment:
                                    MainAxisAlignment.spaceBetween,
                                children: [
                                  Expanded(
                                    child: Text(
                                      post.title,
                                      style: const TextStyle(
                                        fontSize: 20,
                                        fontWeight: FontWeight.bold,
                                      ),
                                    ),
                                  ),
                                  PopupMenuButton<String>(
                                    onSelected: (value) {
                                      if (value == 'edit') {
                                        _openAddingPage(post: post);
                                      } else if (value == 'delete') {
                                        _deletePost(post);
                                      }
                                    },
                                    itemBuilder: (context) => const [
                                      PopupMenuItem(
                                        value: 'edit',
                                        child: Text('Edit'),
                                      ),
                                      PopupMenuItem(
                                        value: 'delete',
                                        child: Text('Delete'),
                                      ),
                                    ],
                                  ),
                                ],
                              ),
                              //===========================================categories box========================================================
                              const SizedBox(height: 8),
                              Text(post.content),
                              const SizedBox(height: 12),
                              Row(
                                mainAxisAlignment:
                                    MainAxisAlignment.spaceBetween,
                                children: [
                                  Text(
                                    post.author ?? '',
                                    style: const TextStyle(
                                      fontWeight: FontWeight.w600,
                                      color: Colors.blue,
                                    ),
                                  ),
                                  Text(
                                    'ID: ${post.id}',
                                    style: const TextStyle(color: Colors.grey),
                                  ),
                                ],
                              ),
                            ],
                          ),
                        ),
                      );
                    },
                  ),
          ),
        ],
      ),
      floatingActionButton: Row(
        mainAxisSize: MainAxisSize.min,
        mainAxisAlignment: MainAxisAlignment.end,
        children: [
          FloatingActionButton(
            heroTag: 'bingung',
            onPressed: _openCategoryDialog,
            child: const Icon(Icons.add_box),
          ),

          const SizedBox(width: 10),

          FloatingActionButton(
            heroTag: 'bengong',
            onPressed: _openAddingPage,
            child: const Icon(Icons.add),
          ),
        ],
      ),
    );
  }
}
