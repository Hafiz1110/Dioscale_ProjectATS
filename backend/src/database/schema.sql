	create database db_dioscale;
	use db_dioscale;

	CREATE TABLE users (
		id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
		username VARCHAR(100) NOT NULL,
		email VARCHAR(100) NOT NULL UNIQUE,
		password_hash VARCHAR(255) NOT NULL,
		role_as ENUM('admin', 'customer') DEFAULT 'customer',
		created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
	) ENGINE=InnoDB;

	CREATE TABLE categories (
		id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
		categories_name VARCHAR(100) NOT NULL,
		description_text varchar(255) NOT NULL,
		created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
	) ENGINE=InnoDB;

	CREATE TABLE products (
		id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
		category_id INT UNSIGNED NOT NULL,
		product_name VARCHAR(150) NOT NULL,
		description_text varchar(255),
		price int(12) NOT NULL,
		image_url VARCHAR(255),
		stock INT UNSIGNED DEFAULT 0,
		created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

		CONSTRAINT fk_products_category
			FOREIGN KEY (category_id)
			REFERENCES categories(id)
			ON UPDATE CASCADE
			ON DELETE RESTRICT
	) ENGINE=InnoDB;

	CREATE TABLE orders (
		id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
		user_id INT UNSIGNED NOT NULL,
		product_id INT UNSIGNED NULL,

		project_name VARCHAR(150) NOT NULL,
		description_text varchar(255),
		scale VARCHAR(50),
		price int,

		created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

		CONSTRAINT fk_orders_user
			FOREIGN KEY (user_id)
			REFERENCES users(id)
			ON UPDATE CASCADE
			ON DELETE RESTRICT,

		CONSTRAINT fk_orders_product
			FOREIGN KEY (product_id)
			REFERENCES products(id)
			ON UPDATE CASCADE
			ON DELETE SET NULL
	) ENGINE=InnoDB;

	CREATE TABLE order_images (
		id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
		order_id INT UNSIGNED NOT NULL,
		image_url VARCHAR(255) NOT NULL,
		uploaded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

		CONSTRAINT fk_order_images_order
			FOREIGN KEY (order_id)
			REFERENCES orders(id)
			ON UPDATE CASCADE
			ON DELETE CASCADE
	) ENGINE=InnoDB;	

	CREATE TABLE transactions (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    order_id INT UNSIGNED NOT NULL,

    amount DECIMAL(12,2) NOT NULL,
    payment_method VARCHAR(50),

    payment_status ENUM(
        'pending',
        'success',
        'failed'
    ) DEFAULT 'pending',

    paid_at TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_transactions_order
        FOREIGN KEY (order_id)
        REFERENCES orders(id)
        ON UPDATE CASCADE
        ON DELETE RESTRICT
) ENGINE=InnoDB;



	