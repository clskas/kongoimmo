class UserVerification {
  final int trustLevel;

  const UserVerification({required this.trustLevel});

  factory UserVerification.fromJson(Map<String, dynamic> json) {
    return UserVerification(
      trustLevel: (json['trustLevel'] as num?)?.toInt() ?? 0,
    );
  }
}
