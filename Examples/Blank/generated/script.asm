; Converted from Woowava-to-nasm 0.0.0
org 0x7C00

__start__:
	jmp __end__

__end__:

times 510-($-$$) db 0
dw 0XAA55