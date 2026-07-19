import 'package:flutter/material.dart';
import 'package:url_launcher/url_launcher.dart';
import '../services/api_client.dart';
import '../theme/app_colors.dart';

class AdBanner extends StatefulWidget {
  final String position;
  const AdBanner({super.key, required this.position});

  @override
  State<AdBanner> createState() => _AdBannerState();
}

class _AdBannerState extends State<AdBanner> {
  final _api = ApiClient();
  List<dynamic> _ads = [];
  bool _loading = true;

  @override
  void initState() { super.initState(); _load(); }

  Future<void> _load() async {
    try {
      _ads = await _api.getAdvertisements(position: widget.position);
      if (mounted) setState(() => _loading = false);
    } catch (_) { if (mounted) setState(() => _loading = false); }
  }

  @override
  Widget build(BuildContext context) {
    if (_loading || _ads.isEmpty) return const SizedBox.shrink();
    return SizedBox(
      height: 100,
      child: ListView.separated(
        scrollDirection: Axis.horizontal,
        padding: const EdgeInsets.symmetric(horizontal: 12),
        itemCount: _ads.length,
        separatorBuilder: (_, __) => const SizedBox(width: 8),
        itemBuilder: (_, i) {
          final ad = _ads[i] as Map<String, dynamic>;
          return GestureDetector(
            onTap: () {
              final link = ad['link_url'] as String?;
              if (link != null) launchUrl(Uri.parse(link), mode: LaunchMode.externalApplication);
            },
            child: Container(
              width: 160, height: 100,
              decoration: BoxDecoration(
                color: AppColors.cream,
                borderRadius: BorderRadius.circular(10),
                image: ad['image_url'] != null ? DecorationImage(image: NetworkImage(ad['image_url']!), fit: BoxFit.cover) : null,
              ),
              alignment: ad['image_url'] == null ? Alignment.center : Alignment.bottomLeft,
              padding: const EdgeInsets.all(8),
              child: ad['image_url'] == null
                ? Text(ad['title'] ?? '', style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w600, color: AppColors.gold))
                : Container(
                    padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                    decoration: BoxDecoration(color: Colors.black.withValues(alpha: 0.5), borderRadius: BorderRadius.circular(4)),
                    child: Text(ad['title'] ?? '', style: const TextStyle(fontSize: 9, color: Colors.white)),
                  ),
            ),
          );
        },
      ),
    );
  }
}
