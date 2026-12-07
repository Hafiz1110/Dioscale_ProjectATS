import 'dart:convert';

import 'package:http/http.dart' as http;
import 'package:http_parser/http_parser.dart';
import 'package:image_picker/image_picker.dart';

class DioScaleUser {
  final int id;
  final String name;
  final String email;
  final String role;

  const DioScaleUser({
    required this.id,
    required this.name,
    required this.email,
    required this.role,
  });

  factory DioScaleUser.fromJson(Map<String, dynamic> json) => DioScaleUser(
    id: int.tryParse(json['id']?.toString() ?? '') ?? 0,
    name: json['name']?.toString() ?? '',
    email: json['email']?.toString() ?? '',
    role: json['role']?.toString() ?? 'customer',
  );
}

class AuthSession {
  final DioScaleUser user;
  final String token;

  const AuthSession({required this.user, required this.token});

  factory AuthSession.fromJson(Map<String, dynamic> json) {
    final data = _mapFromJson(json['data'], 'respons autentikasi');
    return AuthSession(
      user: DioScaleUser.fromJson(
        _mapFromJson(data['user'], 'profil pengguna'),
      ),
      token: data['token']?.toString() ?? '',
    );
  }
}

class Category {
  final int id;
  final String name;
  final String descriptionText;

  const Category({
    required this.id,
    required this.name,
    this.descriptionText = '',
  });

  factory Category.fromJson(Map<String, dynamic> json) => Category(
    id: int.tryParse(json['id']?.toString() ?? '') ?? 0,
    name: json['name']?.toString() ?? '',
    descriptionText: json['description_text']?.toString() ?? '',
  );
}

class Product {
  final int id;
  final int categoryId;
  final String categoryName;
  final String name;
  final String? description;
  final int price;
  final String? imageUrl;
  final int stock;

  const Product({
    required this.id,
    required this.categoryId,
    required this.categoryName,
    required this.name,
    required this.description,
    required this.price,
    required this.imageUrl,
    required this.stock,
  });

  factory Product.fromJson(Map<String, dynamic> json) => Product(
    id: int.tryParse(json['id']?.toString() ?? '') ?? 0,
    categoryId: int.tryParse(json['category_id']?.toString() ?? '') ?? 0,
    categoryName: json['category_name']?.toString() ?? '',
    name: json['product_name']?.toString() ?? '',
    description: json['description_text']?.toString(),
    price: int.tryParse(json['price']?.toString() ?? '') ?? 0,
    imageUrl: json['image_url']?.toString(),
    stock: int.tryParse(json['stock']?.toString() ?? '') ?? 0,
  );
}

class Order {
  final int id;
  final String username;
  final int? productId;
  final String projectName;
  final String? description;
  final String? scale;
  final String? productName;
  final int? price;
  final DateTime? createdAt;

  const Order({
    required this.id,
    required this.username,
    required this.productId,
    required this.projectName,
    this.description,
    this.scale,
    this.productName,
    this.price,
    this.createdAt,
  });

  factory Order.fromJson(Map<String, dynamic> json) => Order(
    id: int.tryParse(json['id']?.toString() ?? '') ?? 0,
    username: json['username']?.toString() ?? '',
    productId: int.tryParse(json['product_id']?.toString() ?? ''),
    projectName: json['project_name']?.toString() ?? '',
    description: json['description_text']?.toString(),
    scale: json['scale']?.toString(),
    productName: json['product_name']?.toString(),
    price: int.tryParse(json['price']?.toString() ?? ''),
    createdAt: DateTime.tryParse(json['created_at']?.toString() ?? ''),
  );
}

Map<String, dynamic> _mapFromJson(dynamic value, String label) {
  if (value is Map<String, dynamic>) return value;
  throw FormatException('Format $label dari server tidak valid');
}

List<dynamic> _listFromData(http.Response response, String fallback) {
  final body = _decodeMap(response, fallback);
  final data = body['data'];
  if (data is List<dynamic>) return data;
  throw FormatException('Format data dari server tidak valid');
}

Map<String, dynamic> _decodeMap(http.Response response, String fallback) {
  try {
    return _mapFromJson(jsonDecode(response.body), fallback);
  } on FormatException {
    throw Exception(fallback);
  }
}

Exception _responseError(http.Response response, String fallback) {
  try {
    final body = _mapFromJson(jsonDecode(response.body), fallback);
    final message = body['message']?.toString();
    return Exception(
      message?.isNotEmpty == true
          ? message
          : '$fallback (${response.statusCode})',
    );
  } on FormatException {
    return Exception('$fallback (${response.statusCode})');
  }
}

class ApiService {
  static const _configuredBaseUrl = String.fromEnvironment('API_BASE_URL');

  static MediaType _imageMediaType(XFile image) {
    final extension = image.name.split('.').last.toLowerCase();
    final subtype = switch (extension) {
      'jpg' || 'jpeg' => 'jpeg',
      'png' => 'png',
      'webp' => 'webp',
      _ => throw FormatException('Format gambar harus JPG, PNG, atau WEBP'),
    };
    return MediaType('image', subtype);
  }

  static String get baseUrl {
    if (_configuredBaseUrl.isNotEmpty) {
      return _configuredBaseUrl.replaceFirst(RegExp(r'/$'), '');
    }

    return 'https://dioscale-project-ats-knl6.vercel.app/api';
  }

  static Map<String, String> _headers(String? token, {bool json = false}) => {
    if (json) 'Content-Type': 'application/json',
    if (token != null) 'Authorization': 'Bearer $token',
  };

  static Future<AuthSession> register({
    required String name,
    required String email,
    required String password,
  }) async {
    final response = await http.post(
      Uri.parse('$baseUrl/auth/register'),
      headers: _headers(null, json: true),
      body: jsonEncode({'name': name, 'email': email, 'password': password}),
    );
    if (response.statusCode == 201) {
      return AuthSession.fromJson(_decodeMap(response, 'Gagal mendaftar'));
    }
    throw _responseError(response, 'Gagal mendaftar');
  }

  static Future<AuthSession> login({
    required String email,
    required String password,
  }) async {
    final response = await http.post(
      Uri.parse('$baseUrl/auth/login'),
      headers: _headers(null, json: true),
      body: jsonEncode({'email': email, 'password': password}),
    );
    if (response.statusCode == 200) {
      return AuthSession.fromJson(_decodeMap(response, 'Gagal masuk'));
    }
    throw _responseError(response, 'Email atau password salah');
  }

  static Future<DioScaleUser> getCurrentUser({required String token}) async {
    final response = await http.get(
      Uri.parse('$baseUrl/auth/me'),
      headers: _headers(token),
    );
    if (response.statusCode == 200) {
      final body = _decodeMap(response, 'Gagal mengambil profil');
      return DioScaleUser.fromJson(
        _mapFromJson(body['data'], 'profil pengguna'),
      );
    }
    throw _responseError(response, 'Gagal mengambil profil');
  }

  static Future<List<Category>> getCategories() async {
    final response = await http.get(Uri.parse('$baseUrl/categories'));
    if (response.statusCode == 200) {
      return _listFromData(response, 'Gagal mengambil kategori')
          .map((item) => Category.fromJson(_mapFromJson(item, 'kategori')))
          .toList();
    }
    throw _responseError(response, 'Gagal mengambil kategori');
  }

  static Future<Category> createCategory({
    required String name,
    required String descriptionText,
    required String token,
  }) async {
    final response = await http.post(
      Uri.parse('$baseUrl/categories'),
      headers: _headers(token, json: true),
      body: jsonEncode({'name': name, 'description_text': descriptionText}),
    );
    if (response.statusCode == 201) {
      final body = _decodeMap(response, 'Gagal membuat kategori');
      return Category.fromJson(_mapFromJson(body['data'], 'kategori'));
    }
    throw _responseError(response, 'Gagal membuat kategori');
  }

  static Future<Category> updateCategory({
    required int id,
    required String name,
    required String descriptionText,
    required String token,
  }) async {
    final response = await http.put(
      Uri.parse('$baseUrl/categories/$id'),
      headers: _headers(token, json: true),
      body: jsonEncode({'name': name, 'description_text': descriptionText}),
    );
    if (response.statusCode == 200) {
      final body = _decodeMap(response, 'Gagal mengubah kategori');
      return Category.fromJson(_mapFromJson(body['data'], 'kategori'));
    }
    throw _responseError(response, 'Gagal mengubah kategori');
  }

  static Future<void> deleteCategory({
    required int id,
    required String token,
  }) async {
    final response = await http.delete(
      Uri.parse('$baseUrl/categories/$id'),
      headers: _headers(token),
    );
    if (response.statusCode != 200) {
      throw _responseError(response, 'Gagal menghapus kategori');
    }
  }

  static Future<List<Product>> getProducts({
    String? search,
    int? categoryId,
  }) async {
    final query = <String, String>{
      if (search?.trim().isNotEmpty == true) 'search': search!.trim(),
      if (categoryId != null) 'category_id': categoryId.toString(),
    };
    final uri = Uri.parse(
      '$baseUrl/products',
    ).replace(queryParameters: query.isEmpty ? null : query);
    final response = await http.get(uri);
    if (response.statusCode == 200) {
      return _listFromData(
        response,
        'Gagal mengambil produk',
      ).map((item) => Product.fromJson(_mapFromJson(item, 'produk'))).toList();
    }
    throw _responseError(response, 'Gagal mengambil produk');
  }

  static Future<Product> getProductById(int id) async {
    final response = await http.get(Uri.parse('$baseUrl/products/$id'));
    if (response.statusCode == 200) {
      final body = _decodeMap(response, 'Gagal mengambil detail produk');
      return Product.fromJson(_mapFromJson(body['data'], 'produk'));
    }
    throw _responseError(response, 'Gagal mengambil detail produk');
  }

  static Future<void> createProduct({
    required String token,
    required int categoryId,
    required String name,
    required int price,
    required int stock,
    String? description,
    XFile? image,
  }) async {
    final request = http.MultipartRequest(
      'POST',
      Uri.parse('$baseUrl/products'),
    )..headers.addAll(_headers(token));

    request.fields.addAll({
      'category_id': categoryId.toString(),
      'product_name': name,
      'price': price.toString(),
      'stock': stock.toString(),
      if (description?.trim().isNotEmpty == true)
        'description_text': description!.trim(),
    });
    if (image != null) {
      request.files.add(
        http.MultipartFile.fromBytes(
          'image',
          await image.readAsBytes(),
          filename: image.name,
          contentType: _imageMediaType(image),
        ),
      );
    }

    final streamedResponse = await request.send();
    final response = await http.Response.fromStream(streamedResponse);
    if (response.statusCode != 201) {
      throw _responseError(response, 'Gagal membuat produk');
    }
  }

  static Future<void> updateProduct({
    required String token,
    required int id,
    int? categoryId,
    String? name,
    String? description,
    int? price,
    int? stock,
    XFile? image,
  }) async {
    final fields = <String, String>{
      if (categoryId != null) 'category_id': categoryId.toString(),
      if (name != null) 'product_name': name,
      if (description != null) 'description_text': description,
      if (price != null) 'price': price.toString(),
      if (stock != null) 'stock': stock.toString(),
    };
    late final http.Response response;
    if (image == null) {
      response = await http.put(
        Uri.parse('$baseUrl/products/$id'),
        headers: _headers(token, json: true),
        body: jsonEncode(fields),
      );
    } else {
      final request = http.MultipartRequest(
        'PUT',
        Uri.parse('$baseUrl/products/$id'),
      )..headers.addAll(_headers(token));
      request.fields.addAll(fields);
      request.files.add(
        http.MultipartFile.fromBytes(
          'image',
          await image.readAsBytes(),
          filename: image.name,
          contentType: _imageMediaType(image),
        ),
      );
      final streamedResponse = await request.send();
      response = await http.Response.fromStream(streamedResponse);
    }
    if (response.statusCode != 200) {
      throw _responseError(response, 'Gagal mengubah produk');
    }
  }

  static Future<void> deleteProduct({
    required int id,
    required String token,
  }) async {
    final response = await http.delete(
      Uri.parse('$baseUrl/products/$id'),
      headers: _headers(token),
    );
    if (response.statusCode != 200) {
      throw _responseError(response, 'Gagal menghapus produk');
    }
  }

  static Future<List<Order>> getOrders({required String token}) async {
    final response = await http.get(
      Uri.parse('$baseUrl/orders'),
      headers: _headers(token),
    );
    if (response.statusCode == 200) {
      return _listFromData(
        response,
        'Gagal mengambil pesanan',
      ).map((item) => Order.fromJson(_mapFromJson(item, 'pesanan'))).toList();
    }
    throw _responseError(response, 'Gagal mengambil pesanan');
  }

  static Future<void> createOrder({
    required String token,
    required String projectName,
    int? productId,
    int quantity = 1,
    bool simulatePayment = false,
    String? description,
    String? scale,
    int? price,
    List<String>? imageUrls,
  }) async {
    final response = await http.post(
      Uri.parse('$baseUrl/orders'),
      headers: _headers(token, json: true),
      body: jsonEncode({
        'project_name': projectName,
        if (productId != null) 'product_id': productId,
        if (productId != null) 'quantity': quantity,
        if (simulatePayment) 'simulate_payment': true,
        if (description?.trim().isNotEmpty == true)
          'description_text': description!.trim(),
        if (scale?.trim().isNotEmpty == true) 'scale': scale!.trim(),
        if (price != null) 'price': price,
        if (imageUrls?.isNotEmpty == true) 'image_urls': imageUrls,
      }),
    );
    if (response.statusCode != 201) {
      throw _responseError(response, 'Gagal membuat pesanan');
    }
  }

  static Future<Order> getOrderById({
    required int id,
    required String token,
  }) async {
    final response = await http.get(
      Uri.parse('$baseUrl/orders/$id'),
      headers: _headers(token),
    );
    if (response.statusCode == 200) {
      final body = _decodeMap(response, 'Gagal mengambil detail pesanan');
      return Order.fromJson(_mapFromJson(body['data'], 'pesanan'));
    }
    throw _responseError(response, 'Gagal mengambil detail pesanan');
  }

  static Future<void> deleteOrder({
    required int id,
    required String token,
  }) async {
    final response = await http.delete(
      Uri.parse('$baseUrl/orders/$id'),
      headers: _headers(token),
    );
    if (response.statusCode != 200) {
      throw _responseError(response, 'Gagal menghapus pesanan');
    }
  }

  static Future<void> addOrderImage({
    required int orderId,
    required String imageUrl,
    required String token,
  }) async {
    final response = await http.post(
      Uri.parse('$baseUrl/orders/$orderId/images'),
      headers: _headers(token, json: true),
      body: jsonEncode({'image_url': imageUrl}),
    );
    if (response.statusCode != 201) {
      throw _responseError(response, 'Gagal menambahkan gambar pesanan');
    }
  }

  static Future<void> deleteOrderImage({
    required int imageId,
    required String token,
  }) async {
    final response = await http.delete(
      Uri.parse('$baseUrl/order-images/$imageId'),
      headers: _headers(token),
    );
    if (response.statusCode != 200) {
      throw _responseError(response, 'Gagal menghapus gambar pesanan');
    }
  }

  static Future<void> createTransaction({
    required int orderId,
    required String token,
    double? amount,
    String? paymentMethod,
  }) async {
    final response = await http.post(
      Uri.parse('$baseUrl/orders/$orderId/transactions'),
      headers: _headers(token, json: true),
      body: jsonEncode({
        if (amount != null) 'amount': amount,
        if (paymentMethod?.trim().isNotEmpty == true)
          'payment_method': paymentMethod!.trim(),
      }),
    );
    if (response.statusCode != 201) {
      throw _responseError(response, 'Gagal membuat transaksi');
    }
  }

  static Future<List<Map<String, dynamic>>> getTransactions({
    required String token,
  }) async {
    final response = await http.get(
      Uri.parse('$baseUrl/transactions'),
      headers: _headers(token),
    );
    if (response.statusCode == 200) {
      return _listFromData(
        response,
        'Gagal mengambil transaksi',
      ).map((item) => _mapFromJson(item, 'transaksi')).toList();
    }
    throw _responseError(response, 'Gagal mengambil transaksi');
  }

  static Future<void> updateTransactionStatus({
    required int id,
    required String paymentStatus,
    required String token,
  }) async {
    final response = await http.patch(
      Uri.parse('$baseUrl/transactions/$id'),
      headers: _headers(token, json: true),
      body: jsonEncode({'payment_status': paymentStatus}),
    );
    if (response.statusCode != 200) {
      throw _responseError(response, 'Gagal mengubah status transaksi');
    }
  }

  static Future<DioScaleUser> getUserById({
    required int id,
    required String token,
  }) async {
    final response = await http.get(
      Uri.parse('$baseUrl/users/$id'),
      headers: _headers(token),
    );
    if (response.statusCode == 200) {
      final body = _decodeMap(response, 'Gagal mengambil pengguna');
      return DioScaleUser.fromJson(_mapFromJson(body['data'], 'pengguna'));
    }
    throw _responseError(response, 'Gagal mengambil pengguna');
  }
}
