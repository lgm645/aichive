# 인증메일 발송 설정과 장애 확인

AICHIVE는 Supabase Auth에 이메일 발송을 요청한다. 앱 코드 배포와 실제 메일 도착은 별도다. 이메일 소유 확인을 끄거나 학교 메일만 자동 인증하는 방식으로 발송 장애를 우회하지 않는다. 이메일 확인은 학생 인증을 부여하지 않는다.

## 2026-10-29 확인한 문제

- 실제 `aichive-demo` 프로젝트(`hxxlyxcgkioadpqzdgnj`)의 **Authentication → Emails → SMTP Settings → Enable custom SMTP**가 꺼져 있었다.
- [Supabase 기본 발송](https://supabase.com/docs/guides/auth/auth-smtp)은 프로젝트 팀원 주소로 제한된다. 일반 학교 주소를 받으려면 외부 발송 서비스를 연결해야 한다. 수신 주소의 `knu.ac.kr` 문법을 거부하는 앱 정책은 없다.
- 기존 가입 코드는 provider의 non-5xx 오류를 무시했다. 그래서 발송 거절/한도 초과도 `signup_sent`로 표시할 수 있었다. 수정 후에는 발송 불가, 요청 제한, 입력 오류, 일시적 장애를 안전한 문구로 구분한다. 이미 가입된 주소에 관한 응답은 계속 일반적인 접수 안내로 처리한다.
- 조사한24시간 집계 로그에서 해당 가입 시도의 개별 발송 오류는 확인되지 않았다. 특정 수신함의 스팸 차단이나 실제 provider 오류코드를 관찰했다고 주장하지 않는다.

## 운영자가 준비할 것

필요한 것은 **서비스가 자동으로 메일을 보내도록 허용한 발송 계정**과 **승인된 발신 주소**다. 수신자는 학교 메일을 그대로 사용한다. 학교 도메인의 관리 권한을 요구하는 것이 아니다.

| 선택지 | 준비와 용도 |
| --- | --- |
| 소유 도메인 + Resend | 안정적인 서비스 발신 주소를 운영하는 권장 구성. [공식 Supabase 연결 안내](https://resend.com/docs/send-with-supabase-smtp)는 검증된 도메인과 API 키를 요구한다. [확인 당시 무료 한도](https://resend.com/pricing)는 월3,000/일100건이며 도메인 구입 비용은 별도다. |
| Brevo 무료 요금제 | [무료 한도](https://help.brevo.com/hc/en-us/articles/208580669-FAQs-What-are-the-limits-of-the-Free-plan)는 일300건. 가입, 발신자 확인 및 트랜잭션 메일 활성화가 필요하다. 개인 메일 주소나 미인증 도메인은 공급자가 발신 도메인을 대체할 수 있으므로 [정식 운영에는 소유 도메인 인증](https://help.brevo.com/hc/en-us/articles/35852083084178-Domain-setup-for-better-email-deliverability)을 권장한다. 활성화/수신함 도착을 가입만으로 보장하지 않는다. |

요금/조건은2026-10-29에 공식 문서로 확인했다. 새로운 공급자 선택·가입·약관·결제·도메인/DNS 연결은 운영자가 결정한다. 사용자 메일 주소와 인증 링크가 선택한 발송 업체를 통해 처리된다는 점도 확인한다. 키/SMTP 비밀번호는 채팅·Issue·Git·로그·앱의 공개 환경변수에 넣지 않는다.

## 실제 연결 순서

이번 작업에서는 사용자가 Brevo 무료를 선택하고 가입/메일 확인을 마쳤다. 발신자 확인과 SMTP 연결·실제 도착은 별도다. 실제 초기 대시보드에는 첫 발송 전 휴대폰 확인이 필요하다고 표시됐다. 이 단계와 SMTP 키 생성/비밀값 입력은 운영자가 직접 완료한다. 현재 서비스 코드 수정은 PR77로 배포됐지만 SMTP 저장 및 실제 도착 전까지 발송 복구를 완료 처리하지 않는다.

1. 선택한 공급자에서 계정/발신자 확인과 필요한 도메인 인증을 마친다. 키 생성·비밀번호 입력·약관 동의는 사용자가 직접 수행한다.
2. [AICHIVE SMTP 설정](https://supabase.com/dashboard/project/hxxlyxcgkioadpqzdgnj/auth/smtp)을 열고 프로젝트명이 `aichive-demo`인지 확인한다. `notice_all`은 변경하지 않는다.
3. 공급자 화면에서 제공한 **Host, Port, Username, SMTP password, Sender email**과 발신 이름 `AICHIVE`를 입력한다. Resend의 경우 Host=`smtp.resend.com`, Port=`465`, Username=`resend`, Password=사용자가 만든 제한된 발송 API 키다. Brevo는 [공식 SMTP 안내](https://help.brevo.com/hc/en-us/articles/7924908994450-Send-transactional-emails-using-Brevo-SMTP)의 실제 계정 값을 사용한다. Brevo의 SMTP 키와 일반 API 키를 혼동하지 않는다.
4. SMTP 연결을 활성화하고 저장한다. **Confirm email은 켠 상태를 유지**한다. 앱의 이메일 템플릿/PKCE `/auth/confirm` 코드 교환 방식은 변경하지 않는다. 임의의 `token_hash` 예제나 다른 프로젝트의 템플릿을 덮어쓰지 않는다.
5. Site URL은 `https://aichive-eight.vercel.app`, 허용된 callback은 해당 서비스의 `/auth/confirm` 및 기존 recovery 경로와 일치하는지 확인한다. `APP_ORIGIN`과 다르면 먼저 원인을 확인한다. 와일드카드/인증 우회로 해결하지 않는다.
6. 인증 링크를 바꾸는 클릭 추적은 사용하지 않는다. 공급자와 Supabase의 발송 한도를 확인하되 무제한으로 풀지 않는다. Supabase는 custom SMTP 연결 후 기본적으로 시간당30건 제한을 적용하므로, 필요한 변경은 공급자의 한도와 운영자 승인 안에서만 한다.

SMTP 비밀값은 Supabase의 발송 설정에만 저장한다. 이를 위해 Vercel에 service-role 키나 새 SMTP 키를 추가하거나 DB를 변경할 필요는 없다.

## 최소 검증과 완료 기준

사용자가 본인 소유 학교 메일로 가입/미확인 주소의 재요청을 **한 번만** 수행한다. 요청을 시작한 브라우저에서 링크를 연다. 받은 편지함/스팸함과 공급자 발송 상태를 확인하고, 앱에서 이메일 확인 후 로그인되는지 확인한다. 토큰·이메일 전체 주소·비밀번호는 증거에 남기지 않는다. 이메일 확인 후에도 학생 인증은 별도다.

메일이 없으면 실패 유형별로 확인한다:

- 발송 불가: 공급자/발신자 승인·SMTP 자격 증명·발신 주소/도메인 확인. 앱에서 성공 안내가 나오지 않는지도 확인한다.
- 요청 제한: 제한이 끝날 때까지 기다린다. 자동 재전송/반복 가입으로 우회하지 않는다.
- 공급자 접수 후 bounce/reject: 공급자의 정제된 오류 원인과 학교 수신 정책을 확인한다. SMTP 접수만으로 받은 편지함 도착을 완료 처리하지 않는다.
- 메일은 왔으나 확인 실패: 만료/기존 브라우저 PKCE/서비스 callback URL을 확인한다. 이번 발송 설정 문제와 별도로 진단한다.

코드 회귀 테스트와 PR CI가 통과해도 SMTP 연결과 실제 이메일 소유 확인까지 관찰하지 못하면 **실제 발송 복구는 BLOCKED/NOT_RUN**이다. [Task #76](../../harness/tasks/76-signup-email-errors.md)과 [Evidence #76](../../harness/evidence/76-signup-email-errors.md)에 구분해서 기록한다.

## 이미 가입된 주소와 모바일 링크

이미 이메일 확인을 마친 계정이 다시 가입하면, provider가 `user_repeated_signup`으로 처리하면서 새 확인메일을 보내지 않을 수 있다. 계정 존재 여부를 공개하지 않는 일반적인 접수 안내는 유지한다. 재가입 입력은 기존 비밀번호를 바꾸지 않는다. 운영자가 사용자 동의 아래 진단할 때만 해당 요청의 정제된 audit action을 확인하고, 당사자에게 기존 계정 로그인 또는 비밀번호 재설정을 안내한다. 비밀번호/계정 확인 상태를 운영자가 임의로 바꾸지 않는다.

현재 [PKCE 흐름](https://supabase.com/docs/guides/auth/sessions/pkce-flow)은 요청을 시작한 브라우저/기기의 verifier를 사용한다. 모바일 메일 앱의 별도 브라우저에서 링크를 열면 앱 세션 연결이 실패할 수 있다. 메일 수신, provider 이메일 확인, 앱 로그인 성공은 구분한다. 메일의 open/click 기록만으로 사람의 확인·로그인을 완료 처리하지 않는다. 가입/재설정 링크는 요청을 시작한 브라우저에서 열고, 실제 화면/오류와 직접 로그인 결과를 먼저 확인한다.
