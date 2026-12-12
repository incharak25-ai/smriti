import 'dart:convert';
import 'dart:io';
import 'package:flutter/material.dart';
import '../../../../core/constants/app_colors.dart';
import '../../domain/models/memory_photo_model.dart';

class FamilyPhotoGalleryView extends StatefulWidget {
  final List<MemoryPhotoModel> photos;
  final ValueChanged<MemoryPhotoModel> onSelectPhoto;
  final ValueChanged<MemoryPhotoModel> onListenPhoto;

  const FamilyPhotoGalleryView({
    super.key,
    required this.photos,
    required this.onSelectPhoto,
    required this.onListenPhoto,
  });

  @override
  State<FamilyPhotoGalleryView> createState() => _FamilyPhotoGalleryViewState();
}

class _FamilyPhotoGalleryViewState extends State<FamilyPhotoGalleryView> {
  String _selectedCategory = 'all';
  String _searchQuery = '';

  Widget _buildImage(String path) {
    if (path.startsWith('assets/')) {
      return Image.asset(path, fit: BoxFit.cover);
    }
    if (path.startsWith('/family/')) {
      return Image.asset('assets/images$path', fit: BoxFit.cover);
    }
    if (path.startsWith('data:image')) {
      try {
        final commaIdx = path.indexOf(',');
        final base64Str = commaIdx != -1 ? path.substring(commaIdx + 1) : path;
        return Image.memory(base64Decode(base64Str), fit: BoxFit.cover);
      } catch (_) {}
    }
    if (path.startsWith('http://') || path.startsWith('https://')) {
      return Image.network(path, fit: BoxFit.cover);
    }
    if (File(path).existsSync()) {
      return Image.file(File(path), fit: BoxFit.cover);
    }
    return Container(
      color: AppColors.ivoryCard,
      child: const Icon(Icons.broken_image_rounded, color: AppColors.goldDark, size: 36),
    );
  }

  @override
  Widget build(BuildContext context) {
    final filtered = widget.photos.where((photo) {
      final matchesCategory = _selectedCategory == 'all' ||
          photo.relation.toLowerCase().contains(_selectedCategory.toLowerCase()) ||
          photo.title.toLowerCase().contains(_selectedCategory.toLowerCase());

      final matchesSearch = _searchQuery.isEmpty ||
          photo.title.toLowerCase().contains(_searchQuery.toLowerCase()) ||
          photo.relation.toLowerCase().contains(_searchQuery.toLowerCase()) ||
          photo.location.toLowerCase().contains(_searchQuery.toLowerCase());

      return matchesCategory && matchesSearch;
    }).toList();

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        // Search & Filter Header
        Padding(
          padding: const EdgeInsets.symmetric(horizontal: 4, vertical: 8),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              // Search Input
              Container(
                decoration: BoxDecoration(
                  color: AppColors.ivoryCard,
                  borderRadius: BorderRadius.circular(18),
                  border: Border.all(color: AppColors.ivoryBorder),
                ),
                child: TextField(
                  onChanged: (val) => setState(() => _searchQuery = val.trim()),
                  style: const TextStyle(color: AppColors.espresso, fontSize: 13),
                  decoration: const InputDecoration(
                    hintText: 'Search family members, places, milestones...',
                    hintStyle: TextStyle(color: AppColors.brownMuted, fontSize: 13),
                    prefixIcon: Icon(Icons.search_rounded, color: AppColors.goldDark, size: 20),
                    border: InputBorder.none,
                    contentPadding: EdgeInsets.symmetric(horizontal: 16, vertical: 12),
                  ),
                ),
              ),
              const SizedBox(height: 10),

              // Filter Chips
              SingleChildScrollView(
                scrollDirection: Axis.horizontal,
                child: Row(
                  children: [
                    _buildFilterChip('all', 'All Family Photos'),
                    _buildFilterChip('grandson', 'Grandchildren'),
                    _buildFilterChip('daughter', 'Children & Daughters'),
                    _buildFilterChip('wife', 'Life Partners'),
                    _buildFilterChip('gathering', 'Family Gatherings'),
                  ],
                ),
              ),
            ],
          ),
        ),
        const SizedBox(height: 12),

        // Photo Grid
        if (filtered.isEmpty)
          const Padding(
            padding: EdgeInsets.all(32),
            child: Center(
              child: Text(
                'No family photographs match the selected filter.',
                style: TextStyle(color: AppColors.brownMuted, fontSize: 13),
              ),
            ),
          )
        else
          GridView.builder(
            shrinkWrap: true,
            physics: const NeverScrollableScrollPhysics(),
            gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
              crossAxisCount: 2,
              crossAxisSpacing: 14,
              mainAxisSpacing: 14,
              childAspectRatio: 0.72,
            ),
            itemCount: filtered.length,
            itemBuilder: (context, index) {
              final photo = filtered[index];

              return InkWell(
                onTap: () => widget.onSelectPhoto(photo),
                borderRadius: BorderRadius.circular(20),
                child: Container(
                  decoration: BoxDecoration(
                    color: AppColors.ivoryCard,
                    borderRadius: BorderRadius.circular(20),
                    border: Border.all(color: AppColors.ivoryBorder, width: 1.2),
                    boxShadow: [
                      BoxShadow(
                        color: AppColors.espresso.withValues(alpha: 0.06),
                        blurRadius: 12,
                        offset: const Offset(0, 4),
                      ),
                    ],
                  ),
                  clipBehavior: Clip.antiAlias,
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      // Photograph Area
                      Expanded(
                        child: Stack(
                          fit: StackFit.expand,
                          children: [
                            _buildImage(photo.photoUrl),
                            Positioned.fill(
                              child: DecoratedBox(
                                decoration: BoxDecoration(
                                  gradient: LinearGradient(
                                    begin: Alignment.topCenter,
                                    end: Alignment.bottomCenter,
                                    colors: [
                                      Colors.transparent,
                                      Colors.black.withValues(alpha: 0.65),
                                    ],
                                  ),
                                ),
                              ),
                            ),
                            // Year Pill (Top Left)
                            Positioned(
                              top: 8,
                              left: 8,
                              child: Container(
                                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                                decoration: BoxDecoration(
                                  color: Colors.black.withValues(alpha: 0.7),
                                  borderRadius: BorderRadius.circular(10),
                                ),
                                child: Text(
                                  photo.year,
                                  style: const TextStyle(
                                    color: Color(0xFFE9D7B5),
                                    fontSize: 10,
                                    fontWeight: FontWeight.w700,
                                  ),
                                ),
                              ),
                            ),
                            // Archival / Demo Badge (Top Right)
                            Positioned(
                              top: 8,
                              right: 8,
                              child: Container(
                                padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 3),
                                decoration: BoxDecoration(
                                  color: Colors.black.withValues(alpha: 0.75),
                                  borderRadius: BorderRadius.circular(8),
                                  border: Border.all(
                                    color: photo.isDemonstration
                                        ? const Color(0xFFFFD54F).withValues(alpha: 0.6)
                                        : const Color(0xFF81C784).withValues(alpha: 0.6),
                                    width: 0.8,
                                  ),
                                ),
                                child: Text(
                                  photo.isDemonstration ? 'Sample' : 'Verified',
                                  style: TextStyle(
                                    color: photo.isDemonstration
                                        ? const Color(0xFFFFE082)
                                        : const Color(0xFFC8E6C9),
                                    fontSize: 9,
                                    fontWeight: FontWeight.w700,
                                  ),
                                ),
                              ),
                            ),
                            // Relation Tag (Bottom Left)
                            if (photo.relation.isNotEmpty)
                              Positioned(
                                bottom: 8,
                                left: 8,
                                child: Container(
                                  padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                                  decoration: BoxDecoration(
                                    color: const Color(0xFFB5502E),
                                    borderRadius: BorderRadius.circular(8),
                                  ),
                                  child: Text(
                                    photo.relation,
                                    style: const TextStyle(
                                      color: Colors.white,
                                      fontSize: 10,
                                      fontWeight: FontWeight.w700,
                                    ),
                                  ),
                                ),
                              ),
                          ],
                        ),
                      ),

                      // Details & Narration Button
                      Padding(
                        padding: const EdgeInsets.all(12),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              photo.title,
                              style: const TextStyle(
                                fontFamily: 'serif',
                                fontSize: 13,
                                fontWeight: FontWeight.w800,
                                color: AppColors.espresso,
                              ),
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                            ),
                            const SizedBox(height: 2),
                            Text(
                              photo.location,
                              style: const TextStyle(
                                fontSize: 10,
                                color: AppColors.brownMuted,
                              ),
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                            ),
                            const SizedBox(height: 8),

                            // Listen to Story Button
                            ElevatedButton.icon(
                              onPressed: () => widget.onListenPhoto(photo),
                              style: ElevatedButton.styleFrom(
                                backgroundColor: const Color(0xFFEFF4FA),
                                foregroundColor: const Color(0xFF2C5AA0),
                                elevation: 0,
                                padding: const EdgeInsets.symmetric(vertical: 8),
                                shape: RoundedRectangleBorder(
                                  borderRadius: BorderRadius.circular(12),
                                  side: const BorderSide(color: Color(0x332C5AA0)),
                                ),
                              ),
                              icon: const Icon(Icons.volume_up_rounded, size: 15),
                              label: const Text(
                                'Listen',
                                style: TextStyle(fontSize: 11, fontWeight: FontWeight.w800),
                              ),
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),
                ),
              );
            },
          ),
      ],
    );
  }

  Widget _buildFilterChip(String id, String label) {
    final isSelected = _selectedCategory == id;
    return Padding(
      padding: const EdgeInsets.only(right: 8),
      child: ChoiceChip(
        label: Text(label),
        selected: isSelected,
        onSelected: (_) => setState(() => _selectedCategory = id),
        selectedColor: AppColors.goldPrimary,
        labelStyle: TextStyle(
          fontSize: 11,
          fontWeight: isSelected ? FontWeight.w800 : FontWeight.w600,
          color: isSelected ? Colors.white : AppColors.brownText,
        ),
        backgroundColor: AppColors.ivoryCard,
        side: BorderSide(
          color: isSelected ? AppColors.goldDark : AppColors.ivoryBorder,
        ),
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
      ),
    );
  }
}
