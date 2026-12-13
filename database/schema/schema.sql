/* =========================================================
   WedMate — Cơ sở dữ liệu SQL Server
   Mở file này trong SSMS 22 rồi bấm Execute (F5). Chạy lại được nhiều lần
   (sẽ XÓA toàn bộ dữ liệu cũ). Sau đó:  cd backend && npm run seed

   12 bảng cốt lõi : Users, Plans, Tasks, Guests, BudgetCategories, Expenses,
                     VendorCategories, Vendors, SavedVendors, ChatSessions, ChatMessages, Notifications
   3 bảng phụ trợ  : WeddingTables (sơ đồ bàn), VendorPackages (bảng giá), RevokedTokens (đăng xuất)
   ========================================================= */
IF DB_ID('WedMate') IS NULL CREATE DATABASE WedMate;
GO
USE WedMate;
GO

-- Xóa bảng cũ (theo thứ tự khóa ngoại) để chạy lại được nhiều lần
DROP TABLE IF EXISTS Notifications, RevokedTokens, ChatMessages, ChatSessions, AiMessages, AiConversations, SavedVendors, VendorPackages, Vendors, VendorCategories,
  Expenses, BudgetCategories, Guests, WeddingTables, Tasks, Plans, Users;
GO

CREATE TABLE Users (
  Id           INT IDENTITY PRIMARY KEY,
  FullName     NVARCHAR(100) NOT NULL,
  Email        VARCHAR(150)  NOT NULL UNIQUE,
  PasswordHash VARCHAR(100)  NOT NULL,
  Role         VARCHAR(10)   NOT NULL DEFAULT 'couple' CHECK (Role IN ('couple', 'admin')),
  Status       VARCHAR(10)   NOT NULL DEFAULT 'active' CHECK (Status IN ('active', 'locked')),
  PasswordChangedAt DATETIME2 NULL,  -- lần đổi mật khẩu gần nhất: token cấp trước mốc này bị từ chối
  CreatedAt    DATETIME2     NOT NULL DEFAULT SYSDATETIME()
);

-- Mỗi tài khoản cặp đôi chỉ có 1 kế hoạch (UserId UNIQUE)
CREATE TABLE Plans (
  Id          INT IDENTITY PRIMARY KEY,
  UserId      INT NOT NULL UNIQUE REFERENCES Users(Id) ON DELETE CASCADE,
  Name        NVARCHAR(150) NOT NULL,
  BrideName   NVARCHAR(100) NOT NULL,
  GroomName   NVARCHAR(100) NOT NULL,
  WeddingDate DATE NOT NULL,
  Venue       NVARCHAR(200) NULL,
  Budget      DECIMAL(15, 0) NOT NULL DEFAULT 0 CHECK (Budget >= 0),
  UpdatedAt   DATETIME2 NOT NULL DEFAULT SYSDATETIME()
);

CREATE TABLE Tasks (
  Id        INT IDENTITY PRIMARY KEY,
  PlanId    INT NOT NULL REFERENCES Plans(Id) ON DELETE CASCADE,
  Title     NVARCHAR(200) NOT NULL,
  Category  NVARCHAR(50)  NOT NULL,
  DueDate   DATE NOT NULL,
  Status    VARCHAR(10) NOT NULL DEFAULT 'todo' CHECK (Status IN ('todo', 'doing', 'done')),
  CreatedAt DATETIME2 NOT NULL DEFAULT SYSDATETIME()
);

CREATE TABLE WeddingTables (
  Id       INT IDENTITY PRIMARY KEY,
  PlanId   INT NOT NULL REFERENCES Plans(Id) ON DELETE CASCADE,
  Number   INT NOT NULL,
  Label    NVARCHAR(100) NULL,
  Capacity INT NOT NULL DEFAULT 10 CHECK (Capacity BETWEEN 1 AND 30),
  CONSTRAINT UQ_WeddingTables_Number UNIQUE (PlanId, Number)
);

CREATE TABLE Guests (
  Id         INT IDENTITY PRIMARY KEY,
  PlanId     INT NOT NULL REFERENCES Plans(Id) ON DELETE CASCADE,
  FullName   NVARCHAR(100) NOT NULL,
  Phone      VARCHAR(20) NULL,
  GroupName  NVARCHAR(20) NOT NULL DEFAULT N'Bạn bè',
  Companions INT NOT NULL DEFAULT 0 CHECK (Companions BETWEEN 0 AND 20),
  Rsvp       VARCHAR(10) NOT NULL DEFAULT 'pending' CHECK (Rsvp IN ('pending', 'confirmed', 'declined')),
  TableId    INT NULL REFERENCES WeddingTables(Id)  -- xóa bàn: backend tự đặt NULL trước
);

-- Planned: dự toán riêng của từng danh mục (0 = chưa đặt dự toán)
CREATE TABLE BudgetCategories (
  Id      INT IDENTITY PRIMARY KEY,
  PlanId  INT NOT NULL REFERENCES Plans(Id) ON DELETE CASCADE,
  Name    NVARCHAR(50) NOT NULL,
  Planned DECIMAL(15, 0) NOT NULL DEFAULT 0 CHECK (Planned >= 0),
  CONSTRAINT UQ_BudgetCategories_Name UNIQUE (PlanId, Name)
);

CREATE TABLE Expenses (
  Id         INT IDENTITY PRIMARY KEY,
  PlanId     INT NOT NULL REFERENCES Plans(Id) ON DELETE CASCADE,
  CategoryId INT NOT NULL REFERENCES BudgetCategories(Id), -- không cho xóa danh mục đang có khoản chi
  Name       NVARCHAR(150) NOT NULL,
  SpentDate  DATE NOT NULL,
  Amount     DECIMAL(15, 0) NOT NULL CHECK (Amount > 0),
  Note       NVARCHAR(300) NULL
);

CREATE TABLE VendorCategories (
  Id          INT IDENTITY PRIMARY KEY,
  Name        NVARCHAR(50) NOT NULL UNIQUE,
  Description NVARCHAR(200) NULL,
  Active      BIT NOT NULL DEFAULT 1
);

CREATE TABLE Vendors (
  Id          INT IDENTITY PRIMARY KEY,
  CategoryId  INT NOT NULL REFERENCES VendorCategories(Id),
  Name        NVARCHAR(150) NOT NULL,
  District    NVARCHAR(50) NULL,
  PriceRange  NVARCHAR(100) NOT NULL,           -- chữ hiển thị, vd "4,5 – 8,5 triệu ₫ / bàn"
  MinPrice    DECIMAL(15, 0) NULL,               -- backend tự tách từ PriceRange để lọc theo giá
  MaxPrice    DECIMAL(15, 0) NULL,
  Phone       VARCHAR(20) NOT NULL,
  Email       VARCHAR(150) NULL,
  Address     NVARCHAR(250) NOT NULL,
  Description NVARCHAR(1000) NULL,
  Image       VARCHAR(250) NULL,
  Visible     BIT NOT NULL DEFAULT 1
);

CREATE TABLE VendorPackages (
  Id       INT IDENTITY PRIMARY KEY,
  VendorId INT NOT NULL REFERENCES Vendors(Id) ON DELETE CASCADE,
  Name     NVARCHAR(100) NOT NULL,
  Price    NVARCHAR(100) NOT NULL
);

CREATE TABLE SavedVendors (
  UserId   INT NOT NULL REFERENCES Users(Id) ON DELETE CASCADE,
  VendorId INT NOT NULL REFERENCES Vendors(Id) ON DELETE CASCADE,
  PRIMARY KEY (UserId, VendorId)
);

-- ===== Phần AI: lưu lịch sử trò chuyện với WedMate AI =====
CREATE TABLE ChatSessions (
  Id        INT IDENTITY PRIMARY KEY,
  UserId    INT NOT NULL REFERENCES Users(Id) ON DELETE CASCADE,
  Title     NVARCHAR(150) NOT NULL,
  CreatedAt DATETIME2 NOT NULL DEFAULT SYSDATETIME(),
  UpdatedAt DATETIME2 NOT NULL DEFAULT SYSDATETIME()
);

-- Tokens: số token Gemini đã dùng cho câu trả lời (để tính hạn mức mỗi ngày)
CREATE TABLE ChatMessages (
  Id        INT IDENTITY PRIMARY KEY,
  SessionId INT NOT NULL REFERENCES ChatSessions(Id) ON DELETE CASCADE,
  Role      VARCHAR(10) NOT NULL CHECK (Role IN ('user', 'assistant')),
  Content   NVARCHAR(MAX) NOT NULL,
  Tokens    INT NULL,
  CreatedAt DATETIME2 NOT NULL DEFAULT SYSDATETIME()
);

-- ===== Thông báo: nhắc việc đến hạn / quá hạn, cảnh báo vượt ngân sách =====
-- RefKey cho biết thông báo sinh ra từ đâu (vd "overdue:12:2026-12-01") để không tạo trùng.
CREATE TABLE Notifications (
  Id        INT IDENTITY PRIMARY KEY,
  UserId    INT NOT NULL REFERENCES Users(Id) ON DELETE CASCADE,
  Type      VARCHAR(20) NOT NULL CHECK (Type IN ('task_due', 'task_overdue', 'budget_over', 'category_over')),
  Title     NVARCHAR(150) NOT NULL,
  Message   NVARCHAR(300) NOT NULL,
  Link      VARCHAR(100) NOT NULL,
  RefKey    VARCHAR(60) NOT NULL,
  IsRead    BIT NOT NULL DEFAULT 0,
  CreatedAt DATETIME2 NOT NULL DEFAULT SYSDATETIME(),
  CONSTRAINT UQ_Notifications_Ref UNIQUE (UserId, RefKey)
);

-- ===== Đăng xuất: danh sách JWT đã bị thu hồi =====
-- Jti là mã định danh duy nhất trong mỗi token. Bản ghi tự được dọn khi token đã hết hạn.
CREATE TABLE RevokedTokens (
  Jti       VARCHAR(36) PRIMARY KEY,
  UserId    INT NOT NULL REFERENCES Users(Id) ON DELETE CASCADE,
  ExpiresAt DATETIME2 NOT NULL,
  RevokedAt DATETIME2 NOT NULL DEFAULT SYSDATETIME()
);

CREATE INDEX IX_Guests_Plan ON Guests(PlanId);
CREATE INDEX IX_Expenses_Plan ON Expenses(PlanId);
CREATE INDEX IX_ChatMessages_Session ON ChatMessages(SessionId);
CREATE INDEX IX_Tasks_Plan_Due ON Tasks(PlanId, DueDate);
CREATE INDEX IX_RevokedTokens_Expires ON RevokedTokens(ExpiresAt);
GO
