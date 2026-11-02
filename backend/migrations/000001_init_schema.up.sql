-- Initial Schema for Ghana National Association of Garages (GNAG) Zone 5 Backend

CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(150) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(50) DEFAULT 'Member',
    status VARCHAR(30) DEFAULT 'Active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS workshops (
    id VARCHAR(50) PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    location VARCHAR(200) NOT NULL,
    specialization VARCHAR(100),
    capacity INTEGER DEFAULT 10,
    contact_person VARCHAR(100),
    contact_phone VARCHAR(50),
    status VARCHAR(50) DEFAULT 'Active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS members (
    id VARCHAR(50) PRIMARY KEY,
    member_no VARCHAR(50) UNIQUE NOT NULL,
    name VARCHAR(150) NOT NULL,
    phone VARCHAR(50) NOT NULL,
    email VARCHAR(150),
    workshop_id VARCHAR(50),
    chapter VARCHAR(100),
    specialization VARCHAR(100),
    joined VARCHAR(20),
    status VARCHAR(50) DEFAULT 'Active',
    next_of_kin_name VARCHAR(150),
    next_of_kin_relationship VARCHAR(100),
    next_of_kin_phone VARCHAR(50),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (workshop_id) REFERENCES workshops(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS applications (
    id VARCHAR(50) PRIMARY KEY,
    applicant VARCHAR(150) NOT NULL,
    phone VARCHAR(50) NOT NULL,
    email VARCHAR(150),
    workshop_id VARCHAR(50),
    chapter VARCHAR(100),
    specialization VARCHAR(100),
    status VARCHAR(50) DEFAULT 'Pending review',
    submitted VARCHAR(20),
    decision_date VARCHAR(20),
    decision_reason TEXT,
    member_id VARCHAR(50),
    next_of_kin_name VARCHAR(150),
    next_of_kin_relationship VARCHAR(100),
    next_of_kin_phone VARCHAR(50),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS plots (
    id VARCHAR(50) PRIMARY KEY,
    location VARCHAR(200) NOT NULL,
    zone VARCHAR(100),
    dimensions VARCHAR(100),
    status VARCHAR(50) DEFAULT 'Available',
    member_id VARCHAR(50),
    allocated_on VARCHAR(20),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (member_id) REFERENCES members(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS bills (
    id VARCHAR(50) PRIMARY KEY,
    member_id VARCHAR(50) NOT NULL,
    member_name VARCHAR(150) NOT NULL,
    description VARCHAR(255) NOT NULL,
    amount DECIMAL(12, 2) NOT NULL,
    paid DECIMAL(12, 2) DEFAULT 0,
    issued VARCHAR(20),
    due VARCHAR(20),
    status VARCHAR(50) DEFAULT 'Pending',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (member_id) REFERENCES members(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS payments (
    id VARCHAR(50) PRIMARY KEY,
    receipt_no VARCHAR(50) UNIQUE NOT NULL,
    bill_id VARCHAR(50) NOT NULL,
    member_id VARCHAR(50) NOT NULL,
    amount DECIMAL(12, 2) NOT NULL,
    date VARCHAR(20),
    method VARCHAR(50),
    verification VARCHAR(100),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (bill_id) REFERENCES bills(id) ON DELETE CASCADE,
    FOREIGN KEY (member_id) REFERENCES members(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS activities (
    id VARCHAR(50) PRIMARY KEY,
    label VARCHAR(150) NOT NULL,
    description TEXT NOT NULL,
    date VARCHAR(20),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
