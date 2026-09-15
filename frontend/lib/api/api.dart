import 'dart:convert';
import 'package:flutter/foundation.dart';
import 'package:http/http.dart' as http;

class Category {
  final int id;
  final String name;

  Category({required this.id, required this.name});

  factory Category.fromJson(Map<String, dynamic> json) {
    return Category(
      id: int.tryParse(json['id']?.toString() ?? '0') ?? 0,
      name: json['name']?.toString() ?? 'Tanpa nama',
    );
  }
}

class Post {
  final int id;
  final String title;
  final String content;
  final int categoryId;
  final String? categoryName;
  final String? author;

  Post({
    required this.id,
    required this.title,
    required this.content,
    required this.categoryId,
    this.categoryName,
    this.author,
  });

  factory Post.fromJson(Map<String, dynamic> json) {
    return Post(
      id: int.tryParse(json['id']?.toString() ?? '0') ?? 0,
      title: json['title']?.toString() ?? '',
      content: json['content']?.toString() ?? '',
      categoryId: int.tryParse(json['category_id']?.toString() ?? '0') ?? 0,
      categoryName: json['category_name']?.toString(),
      author: json['author']?.toString(),
    );
  }
}

class ApiService {
  static String get baseUrl =>
      'http://${kIsWeb ? 'localhost' : '10.0.2.2'}:3000/api';

  static Future<List<Category>> getCategories() async {
    final response = await http.get(Uri.parse('$baseUrl/categories'));

    if (response.statusCode == 200) {
      final data = jsonDecode(response.body);
      final rawList = data['data'] as List<dynamic>? ?? [];
      return rawList.map((item) => Category.fromJson(item)).toList();
    } else {
      throw Exception('Gagal ambil data kategori: ${response.statusCode}');
    }
  }

  static Future<Category> createCategory({required String name}) async {
    final response = await http.post(
      Uri.parse('$baseUrl/categories'),
      headers: {'Content-Type': 'application/json'},
      body: jsonEncode({'name': name}),
    );

    if (response.statusCode == 201) {
      final data = jsonDecode(response.body);
      return Category.fromJson(data['data']);
    }

    final error = jsonDecode(response.body);
    throw Exception(error['message'] ?? 'Gagal menambah kategori');
  }

  static Future<Category> updateCategory({
    required int id,
    required String name,
  }) async {
    final response = await http.put(
      Uri.parse('$baseUrl/categories/$id'),
      headers: {'Content-Type': 'application/json'},
      body: jsonEncode({'name': name}),
    );

    if (response.statusCode == 200) {
      final data = jsonDecode(response.body);
      return Category.fromJson(data['data']);
    }

    final error = jsonDecode(response.body);
    throw Exception(error['message'] ?? 'Gagal mengubah kategori');
  }

  static Future<void> deleteCategory(int id) async {
    final response = await http.delete(Uri.parse('$baseUrl/categories/$id'));

    if (response.statusCode != 200) {
      final error = jsonDecode(response.body);
      throw Exception(error['message'] ?? 'Gagal menghapus kategori');
    }
  }

  static Future<List<Post>> getPosts({int? categoryId}) async {
    final uri = Uri.parse('$baseUrl/posts').replace(
      queryParameters: categoryId == null
          ? null
          : {'category_id': categoryId.toString()},
    );
    final response = await http.get(uri);

    if (response.statusCode == 200) {
      final data = jsonDecode(response.body);
      final rawList = data['data'] as List<dynamic>? ?? [];
      return rawList.map((item) => Post.fromJson(item)).toList();
    } else {
      throw Exception('Gagal ambil data post: ${response.statusCode}');
    }
  }

  static Future<Post> createPost({
    required String title,
    required String content,
    required int categoryId,
    String author = 'Admin',
  }) async {
    final response = await http.post(
      Uri.parse('$baseUrl/posts'),
      headers: {'Content-Type': 'application/json'},
      body: jsonEncode({
        'title': title,
        'content': content,
        'category_id': categoryId,
        'author': author,
      }),
    );

    if (response.statusCode == 201) {
      final data = jsonDecode(response.body);
      return Post.fromJson(data['data']);
    } else {
      final error = jsonDecode(response.body);
      throw Exception(error['message'] ?? 'Gagal menambah post');
    }
  }

  static Future<Post> updatePost({
    required int id,
    required String title,
    required String content,
    required int categoryId,
    String author = 'Admin',
  }) async {
    final response = await http.put(
      Uri.parse('$baseUrl/posts/$id'),
      headers: {'Content-Type': 'application/json'},
      body: jsonEncode({
        'title': title,
        'content': content,
        'category_id': categoryId,
        'author': author,
      }),
    );

    if (response.statusCode == 200) {
      final data = jsonDecode(response.body);
      return Post(
        id: id,
        title: title,
        content: content,
        categoryId: categoryId,
        author: author,
        categoryName: data['data']?['category_name'],
      );
    } else {
      final error = jsonDecode(response.body);
      throw Exception(error['message'] ?? 'Gagal update post');
    }
  }

  static Future<void> deletePost(int id) async {
    final response = await http.delete(Uri.parse('$baseUrl/posts/$id'));

    if (response.statusCode != 200) {
      final error = jsonDecode(response.body);
      throw Exception(error['message'] ?? 'Gagal hapus post');
    }
  }
}
