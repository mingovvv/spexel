import type { ParsedSpec } from "./types";

export const MOCK_API: ParsedSpec = {
  title: "결제 서비스 API",
  titleEn: "Payment Service API",
  version: "v2.4.0",
  servers: ["https://api.payments.example.kr/v2"],
  endpoints: 24,
  tags: 6,
  schemas: 18,
  parsedAt: "2026-05-02 14:32:08",
  fileName: "payment-service-openapi.yaml",
  fileSize: "84.2 KB",

  tagsList: [
    { name: "결제", description: "결제 거래 처리 관련 API" },
    { name: "환불", description: "환불 요청 / 내역 조회" },
    { name: "결제수단", description: "고객의 결제 수단 등록 / 삭제" },
    { name: "고객", description: "고객 정보 조회" },
  ],
  schemasList: [
    { name: "Payment", type: "object", required: "Y", desc: "결제 객체" },
    { name: "Customer", type: "object", required: "N", desc: "고객 객체" },
    { name: "Refund", type: "object", required: "N", desc: "환불 객체" },
  ],
  endpointList: [
    { method: "GET",    path: "/payments",                    summary: "결제 목록 조회",       tag: "결제" },
    { method: "POST",   path: "/payments",                    summary: "결제 생성",            tag: "결제" },
    { method: "GET",    path: "/payments/{paymentId}",        summary: "결제 상세 조회",       tag: "결제" },
    { method: "POST",   path: "/payments/{paymentId}/cancel", summary: "결제 취소",            tag: "결제" },
    { method: "POST",   path: "/payments/{paymentId}/refund", summary: "환불 요청",            tag: "환불" },
    { method: "GET",    path: "/refunds",                     summary: "환불 내역 조회",       tag: "환불" },
    { method: "GET",    path: "/methods",                     summary: "결제 수단 조회",       tag: "결제수단" },
    { method: "POST",   path: "/methods",                     summary: "결제 수단 등록",       tag: "결제수단" },
    { method: "DELETE", path: "/methods/{methodId}",          summary: "결제 수단 삭제",       tag: "결제수단" },
    { method: "GET",    path: "/customers/{customerId}",      summary: "고객 정보 조회",       tag: "고객" },
  ],

  details: [
    {
      id: "API-001",
      method: "POST",
      path: "/payments",
      summary: "결제 생성",
      tag: "결제",
      description: "신규 결제 요청을 생성하고 PG사에 전달한다.",
      request: [
        { name: "amount",       type: "integer", required: "Y", desc: "결제 금액 (원)",         example: "29900" },
        { name: "currency",     type: "string",  required: "Y", desc: "통화 코드 (ISO-4217)",   example: "KRW" },
      ],
      response: [
        { name: "paymentId",    type: "string",  required: "Y", desc: "결제 식별자",             example: "pay_8c3a91d2" },
        { name: "status",       type: "string",  required: "Y", desc: "결제 상태",               example: "READY" },
      ],
      errors: [
        { code: "INVALID_AMOUNT", http: "400", desc: "결제 금액이 유효하지 않음" },
      ],
    },
  ],
  commonErrors: [
    { code: "INVALID_AMOUNT", http: "400", desc: "결제 금액이 유효하지 않음" },
  ],

  changelog: [
    { ver: "v2.4.0", date: "2026-04-28", author: "김도현", desc: "환불 부분취소 필드 추가" },
    { ver: "v2.3.1", date: "2026-03-12", author: "이수민", desc: "결제수단 응답 스키마 정정" },
    { ver: "v2.3.0", date: "2026-02-04", author: "김도현", desc: "고객 식별자 옵션화" },
    { ver: "v2.2.0", date: "2025-12-19", author: "박재훈", desc: "체크아웃 URL 필드 신설" },
  ],
};
