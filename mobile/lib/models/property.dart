double? _parseDouble(dynamic value) {
  if (value == null) return null;
  if (value is num) return value.toDouble();
  if (value is String) return double.tryParse(value);
  return null;
}

double _parseRequiredDouble(dynamic value, {double fallback = 0}) {
  return _parseDouble(value) ?? fallback;
}

int _parseInt(dynamic value, {int fallback = 0}) {
  if (value == null) return fallback;
  if (value is int) return value;
  if (value is num) return value.toInt();
  if (value is String) return int.tryParse(value) ?? fallback;
  return fallback;
}

int? _parseNullableInt(dynamic value) {
  if (value == null) return null;
  if (value is int) return value;
  if (value is num) return value.toInt();
  if (value is String) return int.tryParse(value);
  return null;
}

class PropertyOwner {
  final String id;
  final String name;
  final String initials;
  final double rating;

  const PropertyOwner({
    required this.id,
    required this.name,
    required this.initials,
    required this.rating,
  });

  factory PropertyOwner.fromJson(Map<String, dynamic> json) {
    return PropertyOwner(
      id: json['id'] as String,
      name: json['name'] as String,
      initials: json['initials'] as String? ?? '??',
      rating: _parseRequiredDouble(json['rating']),
    );
  }
}

class Property {
  final String id;
  final String title;
  final String? description;
  final String propertyType;
  final String listingType;
  final String commune;
  final String? addressDetail;
  final double? lat;
  final double? lng;
  final int bedrooms;
  final int bathrooms;
  final double? areaSqm;
  final double priceUsd;
  final double? priceCdf;
  final List<String> amenities;
  final String verificationBadge;
  final String status;
  final String emoji;
  final int? viewCount;
  final PropertyOwner? owner;

  const Property({
    required this.id,
    required this.title,
    this.description,
    required this.propertyType,
    required this.listingType,
    required this.commune,
    this.addressDetail,
    this.lat,
    this.lng,
    required this.bedrooms,
    required this.bathrooms,
    this.areaSqm,
    required this.priceUsd,
    this.priceCdf,
    required this.amenities,
    required this.verificationBadge,
    required this.status,
    required this.emoji,
    this.viewCount,
    this.owner,
  });

  factory Property.fromJson(Map<String, dynamic> json) {
    return Property(
      id: json['id'] as String,
      title: json['title'] as String,
      description: json['description'] as String?,
      propertyType: json['propertyType'] as String? ?? 'house',
      listingType: json['listingType'] as String? ?? 'rent',
      commune: json['commune'] as String? ?? '',
      addressDetail: json['addressDetail'] as String?,
      lat: _parseDouble(json['lat']),
      lng: _parseDouble(json['lng']),
      bedrooms: _parseInt(json['bedrooms']),
      bathrooms: _parseInt(json['bathrooms']),
      areaSqm: _parseDouble(json['areaSqm']),
      priceUsd: _parseRequiredDouble(json['priceUsd']),
      priceCdf: _parseDouble(json['priceCdf']),
      amenities: (json['amenities'] as List<dynamic>?)
              ?.map((e) => e.toString())
              .toList() ??
          [],
      verificationBadge: json['verificationBadge'] as String? ?? 'unverified',
      status: json['status'] as String? ?? 'active',
      emoji: json['emoji'] as String? ?? '🏠',
      viewCount: _parseNullableInt(json['viewCount']),
      owner: json['owner'] != null
          ? PropertyOwner.fromJson(json['owner'] as Map<String, dynamic>)
          : null,
    );
  }

  String get priceLabel {
    final formatted = priceUsd.toStringAsFixed(0).replaceAllMapped(
          RegExp(r'(\d{1,3})(?=(\d{3})+(?!\d))'),
          (m) => '${m[1]} ',
        );
    final suffix = listingType == 'rent' ? ' \$' : ' \$';
    return '$formatted$suffix';
  }

  String get listingLabel => listingType == 'rent' ? 'Location' : 'Vente';
}
