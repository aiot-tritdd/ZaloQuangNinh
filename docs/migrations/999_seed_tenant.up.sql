BEGIN;

-- Set tenant context so RLS (FORCE ROW LEVEL SECURITY) allows inserts below.
-- SET LOCAL is transaction-scoped and won't leak across connection reuse.
SET LOCAL app.tenant_id = '00000000-0000-0000-0000-000000100001';

-- Seed: Quảng Ninh Museum tenant
INSERT INTO tenants (id, slug, name, locale, timezone)
VALUES (
    '00000000-0000-0000-0000-000000100001',
    'quangninh_museum',
    'Bảo tàng Quảng Ninh',
    'vi',
    'Asia/Ho_Chi_Minh'
) ON CONFLICT (slug) DO NOTHING;

-- Seed: default collection
INSERT INTO collections (id, tenant_id, slug, name, description, is_published)
VALUES (
    '00000000-0000-0000-0000-000000200001',
    '00000000-0000-0000-0000-000000100001',
    'co-vat-lich-su',
    'Cổ vật lịch sử',
    'Bộ sưu tập cổ vật lịch sử Quảng Ninh',
    TRUE
) ON CONFLICT (tenant_id, slug) DO NOTHING;

-- Seed: 3 sample artifacts (all 15 Dublin Core columns populated)
INSERT INTO artifacts (
    id, tenant_id, collection_id,
    dc_title, dc_creator, dc_subject, dc_description,
    dc_publisher, dc_contributor, dc_date, dc_type,
    dc_format, dc_identifier, dc_source, dc_language,
    dc_relation, dc_coverage, dc_rights,
    is_published
) VALUES
(
    '00000000-0000-0000-0000-000000300001',
    '00000000-0000-0000-0000-000000100001',
    '00000000-0000-0000-0000-000000200001',
    'Trống đồng Đông Sơn',
    'Thợ thủ công thời Đông Sơn',
    'Nhạc cụ; Lễ nghi; Đồ đồng',
    'Trống đồng điển hình thời kỳ văn hóa Đông Sơn, thế kỷ 3 TCN',
    'Bảo tàng Quảng Ninh',
    NULL,
    'Thế kỷ 3 TCN',
    'Nhạc cụ',
    'Đồng',
    'QN-DS-001',
    'Khai quật tại Quảng Ninh, 1985',
    'vi',
    NULL,
    'Việt Nam, Quảng Ninh, thế kỷ 3 TCN',
    'Tài sản quốc gia – Bảo tàng Quảng Ninh',
    TRUE
),
(
    '00000000-0000-0000-0000-000000300002',
    '00000000-0000-0000-0000-000000100001',
    '00000000-0000-0000-0000-000000200001',
    'Bình gốm men ngọc thời Trần',
    'Thợ gốm thời Trần',
    'Gốm sứ; Nghệ thuật trang trí',
    'Bình gốm men ngọc đặc trưng phong cách mỹ thuật nhà Trần thế kỷ 13-14',
    'Bảo tàng Quảng Ninh',
    NULL,
    'Thế kỷ 13-14',
    'Đồ dùng',
    'Gốm sứ',
    'QN-TR-002',
    'Thu thập từ khu vực Yên Tử, 2003',
    'vi',
    NULL,
    'Việt Nam, Quảng Ninh, thế kỷ 13-14',
    'Tài sản quốc gia – Bảo tàng Quảng Ninh',
    TRUE
),
(
    '00000000-0000-0000-0000-000000300003',
    '00000000-0000-0000-0000-000000100001',
    '00000000-0000-0000-0000-000000200001',
    'Bia đá ghi công đức chùa Quỳnh Lâm',
    'Triều Lê',
    'Văn bia; Phật giáo; Lịch sử',
    'Bia đá thế kỷ 15 ghi lại công đức trùng tu chùa Quỳnh Lâm dưới triều Lê',
    'Bảo tàng Quảng Ninh',
    NULL,
    '1433',
    'Văn bản',
    'Đá',
    'QN-LE-003',
    'Di chuyển từ chùa Quỳnh Lâm, Đông Triều, 1975',
    'vi',
    NULL,
    'Việt Nam, Quảng Ninh, thế kỷ 15',
    'Tài sản quốc gia – Bảo tàng Quảng Ninh',
    TRUE
)
ON CONFLICT DO NOTHING;

COMMIT;
