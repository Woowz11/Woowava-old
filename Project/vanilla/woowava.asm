; Analyzed from Woowava-Analyze 0.0.0 | Converted from Woowava-to-nasm 0.0.0
; Ванильная библиотека функций Woowava 0.0.0

base_print_char:
	mov ah, 0x0E
	int 0x10
	ret