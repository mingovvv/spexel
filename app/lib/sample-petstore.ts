// Comprehensive sample spec used by the "샘플 불러오기" button.
//
// This bundles a single OpenAPI 3.0 document that intentionally exercises
// every parser path: inline & $ref schemas, query/path/header/body params,
// enum + format, array<Ref>, nested objects, deprecated, multiple servers,
// 2xx/4xx/5xx responses, application/json + form-urlencoded bodies,
// and an x-changelog vendor extension.
//
// Keeping the variable name as PETSTORE_YAML for backwards compatibility
// with existing imports.
export const PETSTORE_YAML = `openapi: 3.0.3
info:
  title: 펫스토어 통합 API
  version: v2.1.0
  description: 다양한 OpenAPI 패턴을 한 곳에 담은 데모 스펙 (회원·결제·반려동물)
  x-title-en: Petstore Integration API

servers:
  - url: https://api.petstore.example.kr/v2
    description: 운영
  - url: https://staging.petstore.example.kr/v2
    description: 스테이징

tags:
  - name: 시스템
    description: 헬스체크 / 웹훅 / 운영 도구
  - name: 인증
    description: 로그인 및 토큰 발급
  - name: 회원
    description: 사용자 가입 / 조회 / 권한
  - name: 결제
    description: 결제 생성 / 영수증 / 환불
  - name: 반려동물
    description: 반려동물 등록 / 조회

paths:

  # ------- 시스템: inline 스키마 (단순) -------
  /system/health:
    get:
      tags: [시스템]
      summary: 헬스체크
      description: 서비스 가용성과 가동 시간을 반환한다.
      responses:
        "200":
          description: 정상
          content:
            application/json:
              schema:
                type: object
                required: [status, uptime]
                properties:
                  status:
                    type: string
                    enum: [ok, degraded, down]
                    description: 서비스 상태
                  uptime:
                    type: integer
                    format: int64
                    description: 가동 시간 (초)
                    example: 86400

  # ------- 시스템: form-urlencoded body -------
  /webhooks/test:
    post:
      tags: [시스템]
      summary: 웹훅 테스트 발송
      description: 지정한 URL로 테스트 이벤트를 보낸다.
      requestBody:
        required: true
        content:
          application/x-www-form-urlencoded:
            schema:
              type: object
              required: [url, event]
              properties:
                url:
                  type: string
                  format: uri
                  description: 수신 URL
                event:
                  type: string
                  enum: [user.created, payment.completed, payment.failed]
                  description: 발송할 이벤트 종류
      responses:
        "202":
          description: 발송 큐에 등록되었습니다.

  # ------- 인증: inline body + $ref response -------
  /auth/login:
    post:
      tags: [인증]
      summary: 로그인
      description: 이메일과 비밀번호로 로그인하고 액세스 토큰을 발급한다.
      requestBody:
        required: true
        content:
          application/json:
            schema:
              type: object
              required: [email, password]
              properties:
                email:
                  type: string
                  format: email
                  description: 가입 이메일
                  example: user@example.com
                password:
                  type: string
                  format: password
                  description: 비밀번호 (8자 이상)
      responses:
        "200":
          description: 로그인 성공
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/TokenResponse'
        "401":
          description: INVALID_CREDENTIALS — 이메일 또는 비밀번호가 일치하지 않음

  # ------- 회원: $ref body / $ref response / array<$ref> -------
  /users:
    get:
      tags: [회원]
      summary: 회원 목록 조회
      parameters:
        - name: status
          in: query
          required: false
          description: 상태 필터
          schema:
            type: string
            enum: [PENDING, ACTIVE, INACTIVE]
        - name: limit
          in: query
          required: false
          description: 한 페이지 항목 수
          schema:
            type: integer
            format: int32
            example: 20
        - name: X-Tenant-Id
          in: header
          required: false
          description: 멀티테넌트 식별자
          schema:
            type: string
      responses:
        "200":
          description: 정상
          content:
            application/json:
              schema:
                type: object
                required: [items, total]
                properties:
                  items:
                    type: array
                    items:
                      $ref: '#/components/schemas/User'
                    description: 회원 배열
                  total:
                    type: integer
                    description: 전체 개수
                    example: 124
    post:
      tags: [회원]
      summary: 회원 등록
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/CreateUserRequest'
      responses:
        "201":
          description: 생성 완료
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/User'
        "409":
          description: DUPLICATE_EMAIL — 이미 가입된 이메일

  /users/{userId}:
    get:
      tags: [회원]
      summary: 회원 상세 조회
      parameters:
        - name: userId
          in: path
          required: true
          description: 회원 식별자 (UUID)
          schema:
            type: string
            format: uuid
      responses:
        "200":
          description: 정상
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/User'
        "404":
          description: USER_NOT_FOUND — 존재하지 않는 회원
    delete:
      tags: [회원]
      summary: 회원 탈퇴
      parameters:
        - name: userId
          in: path
          required: true
          schema:
            type: string
            format: uuid
      responses:
        "204":
          description: 처리 완료 (응답 본문 없음)

  /users/{userId}/role:
    patch:
      tags: [회원]
      summary: 회원 권한 변경
      deprecated: true
      description: v3 이후 /admin/roles 엔드포인트로 대체될 예정.
      parameters:
        - name: userId
          in: path
          required: true
          schema:
            type: string
            format: uuid
      requestBody:
        required: true
        content:
          application/json:
            schema:
              type: object
              required: [role]
              properties:
                role:
                  $ref: '#/components/schemas/UserRole'
      responses:
        "200":
          description: 변경 완료
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/User'

  # ------- 결제: nested objects + 다중 오류 코드 -------
  /payments:
    post:
      tags: [결제]
      summary: 결제 생성
      description: 신규 결제 요청을 생성하고 PG사에 전달한다.
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/CreatePaymentRequest'
      responses:
        "201":
          description: 결제 생성 완료
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/Payment'
        "400":
          description: INVALID_AMOUNT — 결제 금액이 유효하지 않음
        "402":
          description: PAYMENT_METHOD_DENY — 결제 수단 거절
        "409":
          description: DUPLICATE_ORDER_ID — 이미 사용된 주문번호
        "500":
          description: PG_TIMEOUT — PG사 통신 시간 초과

  /payments/{paymentId}/receipt:
    get:
      tags: [결제]
      summary: 결제 영수증 조회
      parameters:
        - name: paymentId
          in: path
          required: true
          schema:
            type: string
        - name: format
          in: query
          required: false
          description: 응답 형식
          schema:
            type: string
            enum: [json, pdf]
            default: json
      responses:
        "200":
          description: 영수증
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/Receipt'
        "404":
          description: PAYMENT_NOT_FOUND — 결제 정보 없음

  # ------- 반려동물: 클래식 inline 스타일 -------
  /pets:
    get:
      tags: [반려동물]
      summary: 반려동물 목록
      responses:
        "200":
          description: 정상

components:
  schemas:
    UserRole:
      type: string
      enum: [MASTER, STAFF, MEMBER]
      description: 회원 권한 등급
    UserStatus:
      type: string
      enum: [PENDING, ACTIVE, INACTIVE]
    User:
      type: object
      required: [id, email, role, status, createdAt]
      properties:
        id:
          type: string
          format: uuid
          description: 회원 식별자
        email:
          type: string
          format: email
        nickname:
          type: string
          description: 닉네임 (없으면 이메일 앞부분 사용)
        role:
          $ref: '#/components/schemas/UserRole'
        status:
          $ref: '#/components/schemas/UserStatus'
        createdAt:
          type: string
          format: date-time
          description: 가입 시각
    CreateUserRequest:
      type: object
      required: [email, password]
      properties:
        email:
          type: string
          format: email
          description: 가입 이메일
        password:
          type: string
          format: password
          description: 비밀번호 (8자 이상)
        nickname:
          type: string
          description: 표시명 (선택)
        role:
          $ref: '#/components/schemas/UserRole'
    TokenResponse:
      type: object
      required: [accessToken, expiresIn, tokenType]
      properties:
        accessToken:
          type: string
          description: JWT 액세스 토큰
        expiresIn:
          type: integer
          format: int32
          description: 만료 시간 (초)
          example: 3600
        tokenType:
          type: string
          example: Bearer
        refreshToken:
          type: string
          description: 리프레시 토큰 (선택)
    CreatePaymentRequest:
      type: object
      required: [amount, currency, orderId, method]
      properties:
        amount:
          type: integer
          description: 결제 금액 (원)
          example: 29900
        currency:
          type: string
          enum: [KRW, USD, JPY]
          description: 통화 코드
        orderId:
          type: string
          description: 가맹점 주문번호
          example: ORD-20260502-0001
        method:
          type: string
          enum: [CARD, BANK, KAKAO, NAVER]
          description: 결제 수단
        customer:
          type: object
          description: 결제자 정보 (선택)
          properties:
            id:
              type: string
            email:
              type: string
              format: email
    Payment:
      type: object
      required: [id, status, amount]
      properties:
        id:
          type: string
          description: 결제 식별자
        status:
          type: string
          enum: [READY, PAID, CANCELLED, FAILED, REFUNDED]
          description: 결제 상태
        amount:
          type: integer
          description: 결제 금액
        approvedAt:
          type: string
          format: date-time
          description: 승인 시각 (실패 시 없음)
        checkoutUrl:
          type: string
          format: uri
          description: 체크아웃 페이지 URL
    Receipt:
      type: object
      properties:
        paymentId:
          type: string
        amount:
          type: integer
        items:
          type: array
          items:
            type: object
            properties:
              name:
                type: string
              price:
                type: integer
        issuedAt:
          type: string
          format: date-time

x-changelog:
  - ver: v2.1.0
    date: "2026-05-02"
    author: 김도현
    desc: 회원 권한 변경 API 추가, 영수증 PDF 포맷 지원
  - ver: v2.0.0
    date: "2026-04-15"
    author: 이수민
    desc: v2 버전업 — UUID 식별자, 통화 다중화
  - ver: v1.3.2
    date: "2026-03-20"
    author: 박재훈
    desc: 결제 거절 사유 코드 세분화
`;
